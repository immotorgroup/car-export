"use client";

import { useRef, useState, useTransition } from "react";
import { lookupVin, type VinLookup, type VinSpec } from "@/app/actions/stock";
import { stockModels } from "@/lib/stock/models";

export interface VinPick {
  make?: string;
  model?: string;
  year?: number;
  spec?: VinSpec;
}
type Found = Exclude<VinLookup, { error: string }>;

interface Props {
  dealerKey?: string;
  defaultValue?: string;
  error?: string;
  makeKo: (name: string) => string;
  onPick: (pick: VinPick) => void;
}

/** 차대번호 17자리 조회 → "이 차가 맞나요?" → 양식 채우기 */
export function VinLookupStep({ dealerKey, defaultValue = "", error, makeKo, onPick }: Props) {
  const [vin, setVin] = useState(defaultValue);
  const [found, setFound] = useState<Found | null>(null);
  const [note, setNote] = useState<{ bad?: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);
  const typed = vin.replace(/[^0-9a-z]/gi, "").length;

  function lookup() {
    setNote(null);
    start(async () => {
      const r = await lookupVin(vin, dealerKey).catch((): VinLookup => ({ error: "조회하지 못했습니다. 잠시 후 다시 눌러 주세요." }));
      if ("error" in r) return setNote({ bad: true, text: r.error });
      setVin(r.vin);
      if (r.duplicate) return setNote({ bad: true, text: r.duplicate });
      if (!r.make) return setNote({ text: "이 번호로는 차종을 알 수 없습니다. 아래에 직접 적어 주세요." });
      setFound(r);
      dialog.current?.showModal();
    });
  }
  function choose(model?: string) {
    dialog.current?.close();
    if (!found) return;
    onPick({ make: found.make, model, year: found.year, spec: model ? found.spec : undefined });
    setNote({ text: model ? "채웠습니다. 등록증과 비교해 보고 빈칸을 마저 적어 주세요." : "모델은 아래에서 직접 골라 주세요." });
  }
  function reject() {
    dialog.current?.close();
    setNote({ text: "아래에서 제조사와 모델을 직접 골라 주세요." });
  }

  const makeName = found?.make ? makeKo(found.make) : "";
  const modelKo = (name: string) => stockModels(found?.make ?? "").find((m) => m.name === name)?.ko ?? name;
  const year = found?.year ? `${found.year}년식 ` : "";
  const single = found?.models.length === 1 ? found.models[0] : undefined;

  return (
    <fieldset className="stock-form__group vin-step">
      <legend>1. 차량정보 조회</legend>
      <p className="muted">자동차등록증이나 말소증의 차대번호 17자리를 넣으면 제조사, 모델, 연식을 채워 드립니다. 차대번호는 손님이 보는 차량 화면에 나옵니다.</p>
      <div className="vin-step__row">
        <input
          name="vin"
          value={vin}
          onChange={(e) => {
            setVin(e.target.value.toUpperCase());
            setNote(null);
          }}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            lookup();
          }}
          maxLength={30}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="영문/숫자 17자리 입력"
          aria-label="차대번호"
          aria-invalid={error ? true : undefined}
        />
        <button type="button" className="btn btn--primary" disabled={busy || !typed} onClick={lookup}>{busy ? "조회 중…" : "조회하기"}</button>
      </div>
      {typed > 0 && typed !== 17 && <p className="muted vin-step__count">{typed} / 17자리</p>}
      {error && <p className="field__error">{error}</p>}
      <p className={note?.bad ? "field__error" : "vin-step__note"} role="status">{note?.text}</p>

      <dialog ref={dialog} className="vin-dialog" aria-labelledby="vin-dialog-title">
        {single ? (
          <>
            <p id="vin-dialog-title"><strong>{year}{makeName} {modelKo(single)}</strong><br />이 차가 맞나요?</p>
            <div className="vin-dialog__actions">
              <button type="button" className="btn btn--ghost" onClick={reject}>아니에요</button>
              <button type="button" className="btn btn--accent" onClick={() => choose(single)}>맞아요</button>
            </div>
          </>
        ) : found?.models.length ? (
          <>
            <p id="vin-dialog-title"><strong>{year}{makeName}</strong><br />모델을 골라 주세요.</p>
            <div className="vin-dialog__actions vin-dialog__actions--list">
              {found.models.map((m) => <button key={m} type="button" className="btn btn--accent" onClick={() => choose(m)}>{modelKo(m)}</button>)}
              <button type="button" className="btn btn--ghost" onClick={() => choose()}>여기에 없어요</button>
            </div>
          </>
        ) : (
          <>
            <p id="vin-dialog-title"><strong>{year}{makeName}</strong><br />이 차가 맞나요? 모델은 직접 골라 주세요.</p>
            <div className="vin-dialog__actions">
              <button type="button" className="btn btn--ghost" onClick={reject}>아니에요</button>
              <button type="button" className="btn btn--accent" onClick={() => choose()}>맞아요</button>
            </div>
          </>
        )}
      </dialog>
    </fieldset>
  );
}
