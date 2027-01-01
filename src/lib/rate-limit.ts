import "server-only";

/** 간단한 횟수 제한 (서버 인스턴스별). 여러 대로 늘리면 Redis 등으로 옮긴다. */
const hits = new Map<string, number[]>();
const recent = (bucket: string, windowMs: number) => (hits.get(bucket) ?? []).filter((t) => Date.now() - t < windowMs);

/** 한 번 세고, 한도를 넘었으면 true */
export function tooMany(bucket: string, limit: number, windowMs = 600_000): boolean {
  const now = [...recent(bucket, windowMs), Date.now()];
  hits.set(bucket, now);
  return now.length > limit;
}

/** 세지 않고 이미 한도에 닿았는지만 본다 */
export const isFull = (bucket: string, limit: number, windowMs = 600_000) => recent(bucket, windowMs).length >= limit;
