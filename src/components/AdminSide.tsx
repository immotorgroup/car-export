"use client";

import { startTransition, useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { removeDoc, reviewListing, type FormState } from "@/app/actions/stock";
import { DOC_KO, STATUS_KO, docUrl, ko } from "@/lib/stock/fields";
import { daysSince, shortDay } from "@/lib/stock/dates";
import type { Listing } from "@/lib/stock/listings";
import { safely } from "@/lib/safe-action";

const OFFLINE = "인터넷 연결을 확인하고 다시 눌러 주세요.";
const review = safely(reviewListing, OFFLINE);
const dropDoc = safely(removeDoc, OFFLINE);
const idle: FormState = { status: "idle" };

type Op = "approve" | "reserve" | "sold" | "reject" | "delete";
const OPS: Record<Listing["status"], [Op, string][]> = {
  pending: [["reject", "판매불가"], ["delete", "삭제"]],
  available: [["reserve", "예약 중"], ["sold", "판매 완료"], ["reject", "광고에서 내리기"]],
  reserved: [["approve", "다시 판매"], ["sold", "판매 완료"], ["reject", "광고에서 내리기"]],
  rejected: [["delete", "삭제"]],
  sold: [["approve", "다시 판매"], ["delete", "삭제"]],
};

interface StatusProps {
  l: Listing;
  owner?: string;
  /** 저장하지 않은 내용이 있을 때 계속할지 묻는다 */
  leaving: () => boolean;
}

/** 수정 화면 오른쪽 위: 지금 상태와 상태 바꾸기. 매물 내용은 건드리지 않는다. */
export function StatusBox({ l, owner, leaving }: StatusProps) {
  const router = useRouter();
  const [state, action, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const r = await review(prev, fd);
    if (r.status === "ok" && fd.get("op") === "delete") router.push("/admin");
    return r;
  }, idle);
  const [country, setCountry] = useState<string | null>(null);

  function run(op: Op, soldCountry = "") {
    if (!leaving()) return;
    if (op === "delete" && !confirm("이 매물과 사진, 서류를 완전히 삭제할까요?")) return;
    const fd = new FormData();
    for (const [k, v] of Object.entries({ id: l.id, seen: l.updatedAt, op, soldCountry })) fd.set(k, v);
    startTransition(() => action(fd));
  }
  const onSite = l.status === "available" || l.status === "reserved";
  const rows: [string, React.ReactNode][] = [
    ["상태", <span key="s" className={`badge badge--${l.status}`}>{STATUS_KO[l.status]}</span>],
    ["광고 날짜", l.approvedAt ? `${shortDay(l.approvedAt)}${onSite ? ` (${daysSince(l.approvedAt)}일째)` : ""}` : "아직 게시하지 않았습니다"],
    ...(onSite ? [["광고중", <a key="a" href={`/vehicle/${l.id.toLowerCase()}`} target="_blank">웹사이트에서 보기</a>] as [string, React.ReactNode]] : []),
    ...(l.soldAt ? [["판매 완료일", [shortDay(l.soldAt), l.soldCountry].filter(Boolean).join(" · ")] as [string, React.ReactNode]] : []),
    ["받은 문의", `${l.inquiries ?? 0}건`],
    ["올린 사람", owner ?? "본사"],
    ["등록 / 수정", `${shortDay(l.createdAt)} / ${shortDay(l.updatedAt)}`],
  ];
  return (
    <section className="bf-box bf-status" aria-label="상태">
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {country === null ? (
        <div className="bf-status__actions">
          {OPS[l.status].map(([op, label]) => (
            <button key={op} type="button" className={`btn btn--sm ${op === "reject" ? "bf-red" : op === "approve" ? "bf-teal" : "btn--ghost"}`} disabled={pending} onClick={() => (op === "sold" ? setCountry("") : run(op))}>{label}</button>
          ))}
        </div>
      ) : (
        <div className="bf-status__actions">
          <input
            aria-label="판매 국가" placeholder="판매 국가 (예: 알바니아)" maxLength={40} value={country} autoFocus
            onChange={(e) => {
              e.stopPropagation();
              setCountry(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              run("sold", country);
            }}
          />
          <button type="button" className="btn btn--sm btn--accent" disabled={pending} onClick={() => run("sold", country)}>판매 완료로 바꾸기</button>
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => setCountry(null)}>취소</button>
        </div>
      )}
      {state.message && <p className={state.status === "ok" ? "bf-note" : "field__error"} role="status">{state.message}</p>}
    </section>
  );
}

const MAX_BYTES = 4 * 1024 * 1024;
/** 휴대폰으로 찍은 서류 사진은 글자가 읽히는 크기로 줄여 올린다 */
async function shrink(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) return file;
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("encode"))), "image/jpeg", 0.85));
  } finally {
    bitmap.close();
  }
}

/** 말소증·수출면장 등. 회사만 본다. */
export function DocBox({ id, docs }: { id: string; docs: NonNullable<Listing["docs"]> }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function upload(kind: string, file: File | undefined) {
    if (!file) return;
    setError("");
    setBusy(kind);
    try {
      const body = await shrink(file).catch(() => null);
      if (!body) return setError("이 사진은 열 수 없습니다. JPG, PNG 사진이나 PDF로 올려 주세요.");
      if (body.size > MAX_BYTES) return setError("파일이 너무 큽니다. 4MB보다 작은 PDF로 올려 주세요.");
      const res = await fetch(`/api/stock-doc?id=${id}&kind=${kind}`, { method: "POST", headers: { "x-stock-upload": "1" }, body }).catch(() => null);
      if (res?.ok) return router.refresh();
      setError(res?.status === 415 ? "PDF, JPG, PNG 파일만 올릴 수 있습니다." : res?.status === 403 ? "로그인이 풀렸습니다. 다시 로그인해 주세요." : "올리지 못했습니다. 잠시 후 다시 해 주세요.");
    } finally {
      setBusy("");
    }
  }
  async function remove(name: string, label: string) {
    if (!confirm(`${label} 파일을 지울까요?`)) return;
    const fd = new FormData();
    fd.set("id", id);
    fd.set("name", name);
    const r = await dropDoc(idle, fd);
    if (r.status === "error") setError(r.message ?? "");
    else router.refresh();
  }

  return (
    <section className="bf-box bf-docs" id="docs" aria-labelledby="docs-title">
      <h2 id="docs-title">서류 <small>회사만 봅니다</small></h2>
      {DOC_KO.map(([kind, label]) => (
        <div key={kind} className="bf-docs__row">
          <label className="btn btn--sm bf-blue bf-upload">
            {busy === kind ? "올리는 중…" : `⬆ ${label} 업로드`}
            <input
              type="file" accept="application/pdf,image/jpeg,image/png,image/webp" disabled={Boolean(busy)}
              onChange={(e) => {
                e.stopPropagation();
                void upload(kind, e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {docs.filter((d) => d.kind === kind).map((d) => (
            <span key={d.name} className="bf-docs__file">
              <a href={docUrl(d.name)} target="_blank">{shortDay(d.at)} {d.name.slice(33).toUpperCase()}</a>
              <button type="button" aria-label={`${ko(DOC_KO, d.kind)} 삭제`} onClick={() => void remove(d.name, label)}>✕</button>
            </span>
          ))}
        </div>
      ))}
      {error && <p className="field__error" role="alert">{error}</p>}
    </section>
  );
}
