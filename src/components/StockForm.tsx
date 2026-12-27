"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { submitListing, type FormState } from "@/app/actions/stock";
import { MAKES, baseName } from "@/lib/catalog";
import {
  ACCIDENT_KO, BODY_KO, COLOR_KO, DRIVE_KO, FUEL_KO, MAKE_KO, MAX_PHOTOS, MODEL_KO, OPTION_KO, REGION_KO, TRANS_KO, type Choice,
} from "@/lib/stock/fields";

interface Photo {
  id: number;
  file: File;
  /** 화면에 보일 작은 미리보기 (원본 60장을 그대로 띄우면 휴대폰 메모리가 부족해진다) */
  preview?: string;
  name?: string;
  failed?: boolean;
}

const OTHER = "__other";

function toJpeg(bitmap: ImageBitmap, maxSide: number): Promise<Blob> {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("encode"))), "image/jpeg", 0.8));
}

/** 휴대폰 사진을 1600px JPEG로 줄인다. 다시 그리므로 사진 속 위치정보(EXIF)도 빠진다. */
async function shrink(file: File): Promise<{ full: Blob; small: Blob }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    return { full: await toJpeg(bitmap, 1600), small: await toJpeg(bitmap, 320) };
  } finally {
    bitmap.close();
  }
}

/** 이동 중 통신이 끊겨도 이어지도록 두 번 더 시도한다. */
async function send(body: Blob, dealerKey?: string): Promise<string> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch("/api/stock-photo", {
      method: "POST",
      headers: { "Content-Type": "image/jpeg", ...(dealerKey ? { "x-dealer-key": dealerKey } : { "x-stock-upload": "1" }) },
      body,
    }).catch(() => null);
    if (res?.ok) return ((await res.json()) as { name: string }).name;
    if (attempt === 2 || (res && res.status < 500)) throw new Error(String(res?.status ?? "network"));
    await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
  }
}

/** 매물 등록 양식. dealerKey가 없으면 관리자 로그인으로 등록한다. */
export function StockForm({ dealerKey }: { dealerKey?: string }) {
  const [round, setRound] = useState(0);
  return <FormBody key={round} dealerKey={dealerKey} onNext={() => setRound((r) => r + 1)} />;
}

function FormBody({ dealerKey, onNext }: { dealerKey?: string; onNext: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitListing, { status: "idle" });
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [body, setBody] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [skipped, setSkipped] = useState(0);
  const nextId = useRef(0);
  const top = useRef<HTMLDivElement>(null);
  // 오류가 난 뒤 고친 칸은 빨간 표시를 바로 지운다
  const [touched, setTouched] = useState<{ state: FormState; names: string[] }>({ state, names: [] });
  const fixed = touched.state === state ? touched.names : [];
  const errors = Object.fromEntries(Object.entries(state.fieldErrors ?? {}).filter(([k]) => !fixed.includes(k) && !(k === "photos" && photos.length) && !(k === "body" && body)));

  useEffect(() => {
    if (state.status !== "idle") top.current?.scrollIntoView({ block: "center" });
  }, [state]);

  const makeDef = MAKES.find((m) => baseName(m.name) === make);
  const uploading = photos.some((p) => !p.name && !p.failed);

  const update = (id: number, change: Partial<Photo>) => setPhotos((all) => all.map((p) => (p.id === id ? { ...p, ...change } : p)));

  async function uploadAll(queue: Photo[]) {
    const worker = async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        const { id, file } = job;
        try {
          const { full, small } = await shrink(file);
          update(id, { preview: URL.createObjectURL(small) });
          update(id, { name: await send(full, dealerKey) });
        } catch {
          update(id, { failed: true });
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  }

  function addPhotos(files: FileList | null) {
    const all = [...(files ?? [])];
    const picked = all.slice(0, MAX_PHOTOS - photos.length).map((file): Photo => ({ file, id: nextId.current++ }));
    setSkipped(all.length - picked.length);
    setPhotos((now) => [...now, ...picked]);
    void uploadAll([...picked]);
  }

  function retryFailed() {
    const failed = photos.filter((p) => p.failed);
    setPhotos((all) => all.map((p) => (p.failed ? { ...p, failed: false } : p)));
    void uploadAll(failed);
  }

  if (state.status === "ok") {
    return (
      <div className="notice notice--ok stock-done" role="status" ref={top}>
        <strong>등록했습니다. (번호 {state.message})</strong>
        <span>회사에서 확인한 뒤 사이트에 올립니다.</span>
        <button type="button" className="btn btn--primary" onClick={onNext}>다음 차 등록하기</button>
      </div>
    );
  }

  const field = (name: string, label: string, input: React.ReactNode, wide = false) => (
    <label className={`field${wide ? " field--wide" : ""}`}>
      <span>{label}</span>
      {input}
      {errors[name] && <span className="field__error">{errors[name]}</span>}
    </label>
  );
  const invalid = (name: string) => (errors[name] ? true : undefined);
  const select = (name: string, choices: readonly Choice[], placeholder = "선택") => (
    <select name={name} defaultValue="" aria-invalid={invalid(name)}>
      <option value="">{placeholder}</option>
      {choices.map(([v, ko]) => <option key={v} value={v}>{ko}</option>)}
    </select>
  );
  const number = (name: string, placeholder: string) => (
    <input name={name} inputMode="numeric" autoComplete="off" placeholder={placeholder} aria-invalid={invalid(name)} />
  );

  return (
    <form
      className="stock-form"
      onChange={(e) => {
        const { name } = e.target as unknown as HTMLInputElement;
        if (name && state.status === "error") setTouched({ state, names: [...fixed, name] });
      }}
      // form action 대신 직접 보내야 오류가 났을 때 적은 내용이 지워지지 않는다
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <div ref={top}>{state.status === "error" && <p className="notice notice--error" role="alert">{state.message}</p>}</div>
      {dealerKey && <input type="hidden" name="dealerKey" value={dealerKey} />}

      <fieldset className="stock-form__group">
        <legend>1. 사진 ({photos.length}/{MAX_PHOTOS})</legend>
        <p className="muted">한 번에 여러 장을 고를 수 있습니다. 앞·뒤·옆·실내·계기판·엔진룸·하부를 골고루 올려 주세요. 첫 사진이 대표 사진이 됩니다. 번호판은 가리고 찍어 주세요.</p>
        <ul className="stock-photos">
          {photos.map((p, i) => (
            <li key={p.id} className={p.failed ? "is-failed" : p.name ? "" : "is-loading"}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.preview ? <img src={p.preview} alt={`사진 ${i + 1}`} /> : <span className="stock-photos__blank" />}
              {p.name && <input type="hidden" name="photos" value={p.name} />}
              <span className="stock-photos__state">{p.failed ? "실패" : !p.name ? "올리는 중" : i === 0 ? "대표" : ""}</span>
              <span className="stock-photos__actions">
                {i > 0 && p.name && <button type="button" onClick={() => setPhotos((all) => [p, ...all.filter((x) => x.id !== p.id)])}>대표로</button>}
                <button type="button" onClick={() => setPhotos((all) => all.filter((x) => x.id !== p.id))}>삭제</button>
              </span>
            </li>
          ))}
          {photos.length < MAX_PHOTOS && (
            <li className="stock-photos__add">
              <label>
                <span>＋ 사진 추가</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={(e) => {
                    addPhotos(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
            </li>
          )}
        </ul>
        {skipped > 0 && <p className="field__error">{MAX_PHOTOS}장까지만 올릴 수 있어서 {skipped}장은 뺐습니다.</p>}
        {!uploading && photos.some((p) => p.failed) && (
          <p className="field__error">
            {photos.filter((p) => p.failed).length}장을 올리지 못했습니다.{" "}
            <button type="button" className="btn btn--ghost btn--sm" onClick={retryFailed}>다시 올리기</button>
          </p>
        )}
        {errors.photos && <p className="field__error">{errors.photos}</p>}
      </fieldset>

      <fieldset className="stock-form__group stock-form__grid">
        <legend>2. 차량</legend>
        {field("make", "제조사 *", (
          <select
            name={make === OTHER ? undefined : "make"}
            value={make}
            aria-invalid={invalid("make")}
            onChange={(e) => {
              setMake(e.target.value);
              setModel(e.target.value === OTHER ? OTHER : "");
            }}
          >
            <option value="">선택</option>
            {MAKES.map((m) => <option key={m.slug} value={baseName(m.name)}>{MAKE_KO[m.slug] ?? m.name}</option>)}
            <option value={OTHER}>기타 (직접 입력)</option>
          </select>
        ))}
        {make === OTHER && field("make", "제조사 이름 *", <input name="make" placeholder="예: Volvo" aria-invalid={invalid("make")} />)}
        {make !== OTHER && field("model", "모델 *", (
          <select
            name={model === OTHER ? undefined : "model"}
            value={model}
            disabled={!make}
            aria-invalid={invalid("model")}
            onChange={(e) => {
              setModel(e.target.value);
              const def = makeDef?.models.find((m) => baseName(m.name) === e.target.value);
              if (def) setBody(def.body);
            }}
          >
            <option value="">{make ? "선택" : "제조사를 먼저 고르세요"}</option>
            {makeDef?.models.map((m) => <option key={m.slug} value={baseName(m.name)}>{MODEL_KO[m.slug] ?? m.name}</option>)}
            <option value={OTHER}>기타 (직접 입력)</option>
          </select>
        ))}
        {model === OTHER && field("model", "모델 이름 *", <input name="model" placeholder="예: Ray" aria-invalid={invalid("model")} />)}
        {field("trim", "등급", <input name="trim" placeholder="예: 2.2 디젤 프레스티지" aria-invalid={invalid("trim")} />)}
        {field("year", "연식 *", number("year", "예: 2019"))}
        {field("mileageKm", "주행거리 (km) *", number("mileageKm", "예: 84000"))}
        {field("body", "차종 *", (
          <select name="body" value={body} onChange={(e) => setBody(e.target.value)} aria-invalid={invalid("body")}>
            <option value="">선택</option>
            {BODY_KO.map(([v, ko]) => <option key={v} value={v}>{ko}</option>)}
          </select>
        ))}
        {field("fuel", "연료 *", select("fuel", FUEL_KO))}
        {field("transmission", "변속기 *", select("transmission", TRANS_KO))}
        {field("drive", "구동", select("drive", DRIVE_KO, "모름"))}
        {field("color", "색상 *", select("color", COLOR_KO))}
        {field("engineCc", "배기량 (cc)", number("engineCc", "예: 2199"))}
        {field("seats", "인승", number("seats", "예: 7"))}
        {field("accident", "사고 이력 *", select("accident", ACCIDENT_KO))}
        {field("region", "차량 위치 *", select("region", REGION_KO))}
        <label className="check field--wide"><input type="checkbox" name="inspection" /> 성능·상태 점검기록부가 있습니다</label>
      </fieldset>

      <fieldset className="stock-form__group">
        <legend>3. 옵션</legend>
        <div className="stock-options">
          {OPTION_KO.map(([v, ko]) => <label key={v} className="check"><input type="checkbox" name="options" value={v} /> {ko}</label>)}
        </div>
      </fieldset>

      <fieldset className="stock-form__group stock-form__grid">
        <legend>4. 회사에만 보이는 정보</legend>
        <p className="muted field--wide">아래 내용은 사이트에 공개하지 않습니다.</p>
        {field("dealerPriceManwon", "희망가 (만원) *", number("dealerPriceManwon", "예: 1250"))}
        {field("plate", "차량번호 또는 차대번호 *", <input name="plate" autoComplete="off" placeholder="예: 12가3456" aria-invalid={invalid("plate")} />)}
        {field("memo", "메모", <textarea name="memo" rows={3} placeholder="사고 부위, 압류·저당, 스마트키 개수 등" aria-invalid={invalid("memo")} />, true)}
      </fieldset>

      <label className="check stock-consent">
        <input type="checkbox" name="consent" aria-invalid={invalid("consent")} />
        <span>이 차를 팔 권한이 있고 내용이 사실입니다. 사진과 차량 정보를 IM MOTOR GROUP 사이트에 올리는 데 동의합니다. *</span>
      </label>
      {errors.consent && <p className="field__error">{errors.consent}</p>}

      <button type="submit" className="btn btn--accent btn--lg btn--block" disabled={pending || uploading}>
        {uploading ? `사진을 올리는 중… (${photos.filter((p) => p.name).length}/${photos.length})` : pending ? "등록하는 중…" : "매물 등록하기"}
      </button>
    </form>
  );
}
