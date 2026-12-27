import "server-only";
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { BlobNotFoundError, BlobPreconditionFailedError, del, get, head, put } from "@vercel/blob";

/**
 * 매물 저장소.
 * - 운영: Vercel Blob 비공개(Private) 저장소. 프로젝트에 연결하면 인증값이 자동으로 들어온다.
 * - 로컬 확인용: STOCK_DIR=폴더경로 를 주면 파일로 저장한다.
 *
 * 매물·딜러 목록은 JSON 파일 하나(DB_KEY)에 모은다. 무료 플랜은 저장소 호출 횟수에 한도가 있어서
 * 차량마다 파일을 따로 두지 않는다. 동시 수정은 ETag 비교 후 쓰기로 막는다.
 */

export const DB_KEY = "stock/db.json";
const dir = () => process.env.STOCK_DIR;
const blobReady = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

export const storageReady = () => Boolean(dir()) || blobReady();

const hash = (b: Buffer) => createHash("sha256").update(b).digest("hex");
let localLock: Promise<unknown> = Promise.resolve();
const filePath = (key: string) => path.join(dir()!, ...key.split("/"));

/** 최신 내용을 읽는다. 없으면 null, 저장소 오류는 예외 (빈 목록으로 오해하지 않도록 구분한다). */
export async function readStored(key: string): Promise<Buffer | null> {
  if (dir()) {
    try {
      return await readFile(filePath(key));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw e;
    }
  }
  const res = await get(key, { access: "private", useCache: false });
  if (!res || res.statusCode !== 200) return null;
  return Buffer.from(await new Response(res.stream).arrayBuffer());
}

/**
 * 조건부 쓰기에 쓸 현재 버전. 파일이 없으면 null.
 * 내려받은 응답의 ETag는 압축 과정에서 바뀔 수 있어서 메타데이터(head)에서 읽는다.
 */
export async function storedVersion(key: string): Promise<string | null> {
  if (dir()) {
    const body = await readStored(key);
    return body && hash(body);
  }
  try {
    return (await head(key)).etag;
  } catch (e) {
    if (e instanceof BlobNotFoundError) return null;
    throw e;
  }
}

export async function writeStored(key: string, body: Buffer, contentType: string): Promise<void> {
  if (dir()) return writeLocal(key, body);
  await put(key, body, { access: "private", contentType, addRandomSuffix: false, allowOverwrite: false });
}

async function writeLocal(key: string, body: Buffer) {
  const file = filePath(key);
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, body);
  await rename(tmp, file);
}

/**
 * 읽은 뒤 다른 사람이 바꾸지 않았을 때만 덮어쓴다. 그 사이 바뀌었으면 false.
 * version이 null이면 새로 만드는 경우다.
 */
export async function writeIfUnchanged(key: string, body: Buffer, contentType: string, version: string | null): Promise<boolean> {
  if (dir()) {
    const run = localLock.then(async () => {
      if ((await storedVersion(key)) !== version) return false;
      await writeLocal(key, body);
      return true;
    });
    localLock = run.catch(() => undefined);
    return run;
  }
  try {
    await put(key, body, {
      access: "private",
      contentType,
      addRandomSuffix: false,
      ...(version ? { allowOverwrite: true, ifMatch: version } : { allowOverwrite: false }),
    });
    return true;
  } catch (e) {
    if (e instanceof BlobPreconditionFailedError) return false;
    // 새로 만들려는 사이에 다른 요청이 먼저 만든 경우
    if (!version && (await storedVersion(key))) return false;
    throw e;
  }
}

export async function removeStored(keys: string[]): Promise<void> {
  if (!keys.length) return;
  if (dir()) {
    await Promise.all(keys.map((k) => rm(filePath(k), { force: true })));
    return;
  }
  await del(keys);
}
