import { isAdmin } from "@/lib/stock/auth";
import { DOC_NAME } from "@/lib/stock/fields";
import { docType, readDoc } from "@/lib/stock/listings";
import { storageReady } from "@/lib/stock/store";

/** 매물 서류 보기. 차주 이름과 주소가 있을 수 있어 로그인한 관리자에게만 보이고 어디에도 저장해 두지 않는다. */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const file = storageReady() && DOC_NAME.test(name) && (await isAdmin()) ? await readDoc(name) : null;
  if (!file) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(file), {
    headers: { "Content-Type": docType(name), "Content-Disposition": "inline", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
  });
}
