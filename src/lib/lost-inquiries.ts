import "server-only";
import type { InquiryRecord } from "./inquiry-delivery";
import { readStored, storageReady, storedVersion, writeIfUnchanged } from "./stock/store";

// 메일로 보내지 못한 문의를 매물 저장소에 남겨 /admin 에서 볼 수 있게 한다.
// 평소에는 쓰지 않는다: 무료 플랜의 저장 횟수(월 2,000회)를 사진 올리는 데 남겨 둔다.
const KEY = "stock/inquiries.json";
const MAX = 200;

export const readLost = async (): Promise<InquiryRecord[]> => {
  const body = storageReady() ? await readStored(KEY) : null;
  return body ? (JSON.parse(body.toString("utf8")) as InquiryRecord[]) : [];
};

async function change(edit: (all: InquiryRecord[]) => InquiryRecord[]): Promise<void> {
  for (let attempt = 0; attempt < 5; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 100 * 2 ** attempt));
    const version = await storedVersion(KEY);
    const body = await readStored(KEY);
    if (version && !body) continue; // 있는데 못 읽었으면 덮어쓰지 않는다
    const all = body ? (JSON.parse(body.toString("utf8")) as InquiryRecord[]) : [];
    if (await writeIfUnchanged(KEY, Buffer.from(JSON.stringify(edit(all).slice(0, MAX))), "application/json", version)) return;
  }
  throw new Error("inquiry storage is busy");
}

export const keepLost = (r: InquiryRecord) => change((all) => [r, ...all]);
export const dropLost = (receivedAt: string) => change((all) => all.filter((r) => r.receivedAt !== receivedAt));
