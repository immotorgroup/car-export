import { revalidatePath } from "next/cache";
import { isAdmin, tooMany } from "@/lib/stock/auth";
import { DOC_KO, ko } from "@/lib/stock/fields";
import { STOCK_ID, addDoc } from "@/lib/stock/listings";

/** 서버가 한 번에 받을 수 있는 크기(4.5MB) 안쪽 */
const MAX_BYTES = 4 * 1024 * 1024;

/** 파일 이름이나 헤더를 믿지 않고 내용으로 종류를 정한다 */
function kindOf(b: Buffer): "pdf" | "jpg" | "png" | null {
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  return null;
}

/** 말소증·수출면장 같은 서류 1개 업로드 (관리자만). ?id=매물번호&kind=종류 */
export async function POST(req: Request) {
  // 다른 사이트에서 관리자 쿠키로 올리는 요청을 막는다 (사용자 지정 헤더는 교차 출처에서 보낼 수 없다)
  if (req.headers.get("x-stock-upload") !== "1" || !(await isAdmin())) return new Response(null, { status: 403 });
  if (tooMany("doc:admin", 200)) return new Response(null, { status: 429 });
  const q = new URL(req.url).searchParams;
  const [id, kind] = [q.get("id") ?? "", q.get("kind") ?? ""];
  if (!STOCK_ID.test(id) || !DOC_KO.some(([v]) => v === kind)) return new Response(null, { status: 400 });
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES) return new Response(null, { status: 413 });
  const body = Buffer.from(await req.arrayBuffer());
  if (body.length > MAX_BYTES) return new Response(null, { status: 413 });
  const ext = kindOf(body);
  if (!ext) return new Response(null, { status: 415 });

  try {
    if (!(await addDoc(id, kind, ko(DOC_KO, kind), body, ext))) return new Response(null, { status: 404 });
  } catch (e) {
    console.error("[stock-doc] save failed", (e as Error).message);
    return new Response(null, { status: 503 });
  }
  revalidatePath("/admin");
  return Response.json({ ok: true });
}
