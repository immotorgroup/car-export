import { PHOTO_NAME } from "@/lib/stock/fields";
import { readPhoto } from "@/lib/stock/listings";
import { storageReady } from "@/lib/stock/store";

/** 비공개 저장소의 매물 사진을 보여준다. 이름이 추측할 수 없는 값이고 내용이 바뀌지 않으므로 CDN에 오래 둔다. */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const photo = storageReady() && PHOTO_NAME.test(name) ? await readPhoto(name) : null;
  if (!photo) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(photo), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400, s-maxage=2592000, immutable" },
  });
}
