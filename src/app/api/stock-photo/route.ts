import { dealerFromKey, isAdmin, tooMany } from "@/lib/stock/auth";
import { savePhoto } from "@/lib/stock/listings";

const MAX_BYTES = 3 * 1024 * 1024;

/** 매물 사진 1장 업로드. 브라우저에서 줄인 JPEG를 본문으로 받는다. (딜러 링크 키 또는 관리자 로그인 필요) */
export async function POST(req: Request) {
  const key = req.headers.get("x-dealer-key") ?? "";
  // 다른 사이트에서 관리자 쿠키로 올리는 요청을 막는다 (사용자 지정 헤더는 교차 출처에서 보낼 수 없다)
  if (!key && req.headers.get("x-stock-upload") !== "1") return new Response(null, { status: 403 });
  const dealer = key ? await dealerFromKey(key) : null;
  if (!dealer && (key || !(await isAdmin()))) return new Response(null, { status: 403 });
  if (tooMany(`photo:${dealer?.id ?? "admin"}`, 1200)) return new Response(null, { status: 429 });
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES) return new Response(null, { status: 413 });

  const body = Buffer.from(await req.arrayBuffer());
  if (body.length > MAX_BYTES) return new Response(null, { status: 413 });
  const isJpeg = body.length > 1000 && body[0] === 0xff && body[1] === 0xd8 && body[2] === 0xff;
  if (!isJpeg) return new Response(null, { status: 415 });

  try {
    return Response.json({ name: await savePhoto(body) });
  } catch (e) {
    console.error("[stock-photo] save failed", (e as Error).message);
    return new Response(null, { status: 503 });
  }
}
