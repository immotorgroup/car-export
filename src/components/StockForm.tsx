"use client";

import { startTransition, useActionState, useEffect, useMemo, useRef, useState } from "react";
import { submitListing, type FormState, type VinSpec } from "@/app/actions/stock";
import { DocBox, StatusBox } from "@/components/AdminSide";
import { PlateEditor } from "@/components/PlateEditor";
import { VinLookupStep, type VinPick } from "@/components/VinLookupStep";
import { MAKES, baseName } from "@/lib/catalog";
import {
  ACCIDENT_KO, BODY_KO, COLOR_KO, CONDITION, DEFECT_KO, DRIVE_KO, FUEL_KO, HISTORY_KO, MAKE_KO, MAX_PHOTOS, OPTION_KO, PROMO_KO, REGION_KO, SALE_KO, STEERING_KO, TRANS_KO, cubic, isFault, photoUrl, type Choice,
} from "@/lib/stock/fields";
import { safely } from "@/lib/safe-action";
import { drawCovers, findPlates, type PlateBox } from "@/lib/plates";
import type { Listing } from "@/lib/stock/listings";
import { stockModels } from "@/lib/stock/models";

interface Photo {
  id: number;
  /** 가리기 전 사진: 새로 고른 파일, 또는 수정할 때 이미 올라가 있던 사진 이름 */
  source: File | string;
  /** 화면에 보일 작은 미리보기 (원본 60장을 그대로 띄우면 휴대폰 메모리가 부족해진다) */
  preview?: string;
  /** 올라간 사진 이름 */
  name?: string;
  busy?: boolean;
  failed?: boolean;
  /** 가린 곳. undefined = 아직 안 찾음, null = 자동으로 찾지 못함 */
  plates?: PlateBox[] | null;
}

const save = safely(submitListing, "인터넷 연결을 확인하고 다시 눌러 주세요. 적은 내용은 그대로 있습니다.");
const OTHER = "__other";

async function toJpeg(bitmap: ImageBitmap, maxSide: number, plates: PlateBox[]): Promise<Blob> {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  await drawCovers(ctx, plates);
  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("encode"))), "image/jpeg", 0.8));
}

async function openPhoto(source: File | string): Promise<ImageBitmap> {
  if (typeof source !== "string") return createImageBitmap(source, { imageOrientation: "from-image" });
  const res = await fetch(photoUrl(source));
  if (!res.ok) throw new Error(String(res.status));
  return createImageBitmap(await res.blob());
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

interface Props {
  /** 없으면 관리자 로그인으로 등록한다 */
  dealerKey?: string;
  /** 고칠 매물. 없으면 새로 등록 */
  initial?: Listing;
  /** 수정을 마치고 돌아갈 주소 */
  backTo?: string;
  /** 열자마자 올라가 있는 사진의 번호판을 찾아 가린다 */
  coverPlates?: boolean;
  /** 회사 화면: 판매가격·상태·서류 칸을 함께 보인다 */
  admin?: {
    /** 1달러 = ?원 */
    rate: number;
    /** 오늘 환율인지 */
    live: boolean;
    /** 희망가에 자동으로 더하는 금액 (USD) */
    addUsd: number;
    /** 올린 사람 */
    owner?: string;
  };
}

/** 매물 등록·수정 양식 */
export function StockForm(props: Props) {
  const [round, setRound] = useState(0);
  return <SavedForm key={round} {...props} onNext={() => setRound((r) => r + 1)} />;
}

/** 저장 결과를 들고 있는다. 다른 곳에서 매물이 바뀌면 양식을 새로 그리되, 방금 저장했을 때는 그대로 두어 안내가 사라지지 않게 한다. */
function SavedForm(props: Props & { onNext: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(save, { status: "idle" });
  const latest = props.initial?.updatedAt;
  const [drawn, setDrawn] = useState(latest);
  if (drawn !== latest && !pending && state.status !== "ok") setDrawn(latest);
  return <FormBody key={drawn} {...props} state={state} action={action} pending={pending} />;
}

const makeKo = (name: string) => MAKE_KO[MAKES.find((m) => baseName(m.name) === name)?.slug ?? ""] ?? name;

interface BodyProps extends Props {
  onNext: () => void;
  state: FormState;
  action: (fd: FormData) => void;
  pending: boolean;
}

function FormBody({ dealerKey, initial, backTo, coverPlates, admin, onNext, state, action, pending }: BodyProps) {
  const form = useRef<HTMLFormElement>(null);
  const known = (makeName: string) => MAKES.some((m) => baseName(m.name) === makeName);
  const knownModel = (makeName: string, modelName: string) => stockModels(makeName).some((m) => m.name === modelName);
  // 고른 값(목록에 없으면 OTHER)과 직접 적은 이름을 함께 둔다
  const [car, setCar] = useState(() => carState(initial?.make ?? "", initial?.model ?? ""));
  function carState(makeName: string, modelName: string) {
    return {
      make: !makeName || known(makeName) ? makeName : OTHER,
      model: (makeName && !known(makeName)) || (modelName && !knownModel(makeName, modelName)) ? OTHER : modelName,
      makeText: known(makeName) ? "" : makeName,
      modelText: knownModel(makeName, modelName) ? "" : modelName,
    };
  }
  const { make, model } = car;
  const [body, setBody] = useState<string>(initial?.body ?? "");
  const [picks, setPicks] = useState<Record<string, string>>(() => ({
    steering: initial?.steering ?? "left",
    drive: initial?.drive ?? "",
    ...Object.fromEntries(CONDITION.map((c) => [`c_${c.key}`, initial?.condition?.[c.key] ?? ""])),
  }));
  const [manwon, setManwon] = useState(initial?.dealerPriceManwon ?? 0);
  // null = 자동 가격을 따른다. 이미 정한 가격은 바꾸지 않는다.
  const [price, setPrice] = useState<string | null>(initial?.priceUsd ? String(initial.priceUsd) : null);
  const [size, setSize] = useState<[number?, number?, number?]>([initial?.lengthCm, initial?.widthCm, initial?.heightCm]);
  const readSize = () => ["lengthCm", "widthCm", "heightCm"].map((k) => {
    const el = form.current?.elements.namedItem(k);
    return (el instanceof HTMLInputElement && Number(el.value.replace(/[,\s]/g, ""))) || undefined;
  }) as [number?, number?, number?];
  const [openCondition] = useState(Boolean(initial?.condition) || Boolean(admin && initial));
  /** 적은 내용이 있으면 상태만 바꾸기 전에 한 번 물어본다 */
  const dirty = useRef(false);
  const [photos, setPhotos] = useState<Photo[]>(() => (initial?.photos ?? []).map((name, i) => ({ id: -1 - i, source: name, name, preview: photoUrl(name) })));
  const [skipped, setSkipped] = useState(0);
  const nextId = useRef(0);
  const photoArea = useRef<HTMLFieldSetElement>(null);
  const scanStarted = useRef(false);
  const [scanned, setScanned] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const top = useRef<HTMLDivElement>(null);
  // 오류가 난 뒤 고친 칸은 빨간 표시를 바로 지운다
  const [touched, setTouched] = useState<{ state: FormState; names: string[] }>({ state, names: [] });
  const fixed = touched.state === state ? touched.names : [];
  const errors = Object.fromEntries(Object.entries(state.fieldErrors ?? {}).filter(([k]) => !fixed.includes(k) && !(k === "photos" && photos.length) && !(k === "body" && body)));

  useEffect(() => {
    if (state.status !== "idle") top.current?.scrollIntoView({ block: "center" });
  }, [state]);

  const working = (p: Photo) => p.busy || (!p.name && !p.failed);
  const uploading = photos.some(working);

  const update = (id: number, change: Partial<Photo>) => setPhotos((all) => all.map((p) => (p.id === id ? { ...p, ...change } : p)));

  /** 번호판을 가리고 1600px JPEG로 줄여 올린다. 다시 그리므로 사진 속 위치정보(EXIF)도 빠진다. */
  async function prepare({ id, source, plates: chosen }: Photo) {
    try {
      const bitmap = await openPhoto(source);
      try {
        const plates = chosen ?? (await findPlates(bitmap).catch(() => null));
        update(id, { plates });
        // 이미 올라간 사진에 가릴 곳이 없으면 다시 올리지 않는다
        if (typeof source === "string" && !plates?.length) return update(id, { name: source, preview: photoUrl(source), busy: false });
        update(id, { preview: URL.createObjectURL(await toJpeg(bitmap, 320, plates ?? [])) });
        update(id, { name: await send(await toJpeg(bitmap, 1600, plates ?? []), dealerKey), busy: false });
      } finally {
        bitmap.close();
      }
    } catch {
      update(id, { failed: true, busy: false });
    }
  }

  async function prepareAll(list: Photo[]) {
    const ids = new Set(list.map((p) => p.id));
    setPhotos((all) => all.map((p) => (ids.has(p.id) ? { ...p, busy: true, failed: false } : p)));
    const queue = [...list];
    const lane = async () => {
      for (let p = queue.shift(); p; p = queue.shift()) await prepare(p);
    };
    await Promise.all([lane(), lane(), lane()]);
  }

  function addPhotos(files: FileList | null) {
    const all = [...(files ?? [])];
    const picked = all.slice(0, MAX_PHOTOS - photos.length).map((source): Photo => ({ source, id: nextId.current++ }));
    setSkipped(all.length - picked.length);
    setPhotos((now) => [...now, ...picked]);
    void prepareAll(picked);
  }

  /** 이미 올라간 사진의 번호판을 찾아 가린다. 저장하기 전까지는 사이트가 바뀌지 않는다. */
  const unchecked = photos.filter((p) => !p.plates && p.name && !p.busy);
  function scan() {
    setScanned(true);
    void prepareAll(unchecked);
  }

  useEffect(() => {
    if (!coverPlates || scanStarted.current) return;
    scanStarted.current = true;
    photoArea.current?.scrollIntoView({ block: "start" });
    scan();
    // 처음 열릴 때 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const editing = photos.find((p) => p.id === editId);
  const editSrc = useMemo(() => (editing ? (typeof editing.source === "string" ? photoUrl(editing.source) : URL.createObjectURL(editing.source)) : ""), [editing?.source]); // eslint-disable-line react-hooks/exhaustive-deps
  const covered = photos.filter((p) => p.plates?.length).length;
  const missed = photos.filter((p) => p.plates === null && !p.failed && !p.busy).length;

  // 사진을 바꾸고 저장하지 않은 채 나가려 하면 브라우저가 한 번 물어본다
  const unsaved = Boolean(initial) && state.status !== "ok" && !pending && (uploading || photos.map((p) => p.name).join() !== initial?.photos.join());
  useEffect(() => {
    if (!unsaved) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [unsaved]);

  if (state.status === "ok") {
    return (
      <div className="notice notice--ok stock-done" role="status" ref={top}>
        <strong>{initial ? "저장했습니다." : "등록했습니다."} (번호 {state.message})</strong>
        {!initial && !state.live && <span>{admin ? "'승인 대기'에 넣었습니다. 아직 사이트에는 나오지 않습니다." : "회사에서 확인한 뒤 사이트에 올립니다."}</span>}
        {state.live && <span>지금 사이트에 나와 있습니다. <a href={`/vehicle/${state.message?.toLowerCase()}`} target="_blank">사이트에서 보기</a></span>}
        {initial && covered > 0 && <span>번호판을 가린 사진 {covered}장을 저장했습니다.</span>}
        <span className="stock-done__actions">
          {(initial || admin) && <a className="btn btn--primary" href={backTo ?? "/admin"}>목록으로</a>}
          {admin && <a className="btn btn--ghost" href={`/admin?edit=${state.message}`}>이 차 계속 수정하기</a>}
          {!initial && <button type="button" className={`btn ${admin ? "btn--ghost" : "btn--primary"}`} onClick={onNext}>다음 차 등록하기</button>}
        </span>
      </div>
    );
  }

  const invalid = (name: string) => (errors[name] ? true : undefined);
  const start = (name: string) => String((initial as unknown as Record<string, unknown> | undefined)?.[name] ?? "");
  const title = (label: string) => (label.endsWith(" *") ? <span>{label.slice(0, -2)}{"\u00a0"}<b className="req" aria-hidden="true">*</b></span> : label);
  const fault = (name: string) => errors[name] && <span className="field__error">{errors[name]}</span>;
  const field = (name: string, label: string, input: React.ReactNode, wide = false) => (
    <label className={`field${wide ? " field--wide" : ""}`}>
      <span>{title(label)}</span>
      <span className="bf-cell">{input}{fault(name)}</span>
    </label>
  );
  const select = (name: string, choices: readonly Choice[], placeholder = "선택") => (
    <select name={name} defaultValue={start(name)} aria-invalid={invalid(name)}>
      <option value="">{placeholder}</option>
      {choices.map(([v, ko]) => <option key={v} value={v}>{ko}</option>)}
    </select>
  );
  const number = (name: string, placeholder: string, label?: string) => (
    <input name={name} defaultValue={start(name)} inputMode="numeric" autoComplete="off" placeholder={placeholder} aria-label={label} aria-invalid={invalid(name)} />
  );
  const text = (name: string, placeholder: string) => <input name={name} defaultValue={start(name)} autoComplete="off" placeholder={placeholder} aria-invalid={invalid(name)} />;
  /** 나란한 단추로 고르는 칸. clear면 고른 단추를 다시 눌러 지울 수 있다. */
  const toggle = (name: string, label: string, choices: readonly Choice[], clear = false) => (
    <div className="field" role="radiogroup" aria-label={label} key={name}>
      <span>{title(label)}</span>
      <span className="bf-cell">
        <span className="bf-toggle">
          {choices.map(([v, ko]) => (
            <label key={v} className={isFault(v) ? "is-fault" : undefined}>
              <input
                type="radio" name={name} value={v} checked={(picks[name] ?? "") === v}
                onChange={() => setPicks((p) => ({ ...p, [name]: v }))}
                onClick={() => clear && picks[name] === v && setPicks((p) => ({ ...p, [name]: "" }))}
              />
              <span>{ko}</span>
            </label>
          ))}
        </span>
        {fault(name)}
      </span>
    </div>
  );
  const tiles = (name: string, choices: readonly Choice[], chosen: string[] | undefined, none?: string) => (
    <div className={`bf-tiles bf-tiles--${name}`}>
      {none && <label className="bf-tiles__none"><input type="checkbox" name={name} value="none" defaultChecked={chosen?.length === 0} onChange={noneChange} /><span>{none}</span></label>}
      {choices.map(([v, ko]) => <label key={v}><input type="checkbox" name={name} value={v} defaultChecked={chosen?.includes(v)} onChange={none ? noneChange : undefined} /><span>{ko}</span></label>)}
    </div>
  );

  /** 차대번호로 알아낸 내용을 채운다. 이미 적은 칸은 전에 등록한 차의 값으로 덮어쓰지 않는다. */
  function fill({ make, model, year, spec }: VinPick) {
    const names: string[] = ["vin"];
    const put = (name: string, value: string | number | undefined, overwrite = false) => {
      const el = form.current?.elements.namedItem(name);
      if (value === undefined || !(el instanceof HTMLInputElement || el instanceof HTMLSelectElement) || (el.value && !overwrite)) return;
      el.value = String(value);
      names.push(name);
    };
    if (make) {
      setCar(carState(make, model ?? ""));
      setBody((model && stockModels(make).find((m) => m.name === model)?.body) || spec?.body || "");
      names.push("make", ...(model ? ["model", "body"] : []));
    }
    put("year", year, true);
    for (const k of ["fuel", "transmission", "engineCc", "seats"] satisfies (keyof VinSpec)[]) put(k, spec?.[k]);
    if (spec?.drive) setPicks((p) => ({ ...p, drive: p.drive || spec.drive! }));
    if (state.status === "error") setTouched({ state, names: [...fixed, ...names] });
    form.current?.querySelector("#car-info")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /** "없음"과 나머지 항목은 함께 고를 수 없다 */
  function noneChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!e.target.checked) return;
    for (const box of form.current?.querySelectorAll<HTMLInputElement>(`input[name=${e.target.name}]`) ?? []) {
      if ((box.value === "none") !== (e.target.value === "none")) box.checked = false;
    }
  }

  const volume = cubic(...size);
  const costUsd = admin ? Math.round((manwon * 10_000) / admin.rate) : 0;
  const auto = costUsd + (admin?.addUsd ?? 0);
  const shownPrice = price ?? (manwon ? String(auto) : "");
  const gap = Number(shownPrice.replace(/[,\s]/g, "")) - costUsd;
  const usd = (n: number) => `$${Math.abs(n).toLocaleString("en-US")}`;
  const status = initial?.status;
  const waiting = `사진을 준비하는 중… (${photos.filter((p) => !working(p)).length}/${photos.length})`;
  const busyLabel = uploading ? waiting : pending ? "저장하는 중…" : null;

  return (
    <form
      ref={form}
      className={`stock-form bf${admin ? " bf--admin" : ""}`}
      onChange={(e) => {
        const el = e.target as unknown as HTMLInputElement;
        dirty.current = true;
        if (el.name === "dealerPriceManwon") setManwon(Number(el.value.replace(/[,\s]/g, "")) || 0);
        if (el.name && state.status === "error") setTouched({ state, names: [...fixed, el.name] });
      }}
      // form action 대신 직접 보내야 오류가 났을 때 적은 내용이 지워지지 않는다
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const by = (e.nativeEvent as SubmitEvent).submitter;
        if (by instanceof HTMLButtonElement && by.name) data.set(by.name, by.value);
        startTransition(() => action(data));
      }}
    >
      <div ref={top}>{state.status === "error" && <p className="notice notice--error" role="alert">{state.message}</p>}</div>
      {dealerKey && <input type="hidden" name="dealerKey" value={dealerKey} />}
      {initial && <input type="hidden" name="id" value={initial.id} />}
      {initial && <input type="hidden" name="seen" value={initial.updatedAt} />}

      <nav className="bf-jump" aria-label="바로 가기"><a href="#car-info">차량 정보</a><a href="#photos">사진</a><a href="#sale">{admin ? "상태 · 가격" : "가격"}</a><a href="#options">옵션</a></nav>

      <div className="bf-cols">
        <div className="bf-main">
          <VinLookupStep dealerKey={dealerKey} defaultValue={initial?.vin} error={errors.vin} makeKo={makeKo} onPick={fill} />

          <fieldset className="bf-box">
            <legend id="car-info">차량 정보</legend>
            {field("make", "제조사 *", (
              <select
                name={make === OTHER ? undefined : "make"}
                value={make}
                aria-invalid={invalid("make")}
                onChange={(e) => setCar({ ...carState("", ""), make: e.target.value, model: e.target.value === OTHER ? OTHER : "" })}
              >
                <option value="">선택</option>
                {MAKES.map((m) => <option key={m.slug} value={baseName(m.name)}>{MAKE_KO[m.slug] ?? m.name}</option>)}
                <option value={OTHER}>기타 (직접 입력)</option>
              </select>
            ))}
            {make === OTHER && field("make", "제조사 이름 (영어) *", (
              <input name="make" value={car.makeText} onChange={(e) => setCar({ ...car, makeText: e.target.value })} placeholder="예: Volvo" aria-invalid={invalid("make")} />
            ))}
            {make !== OTHER && field("model", "모델 *", (
              <select
                name={model === OTHER ? undefined : "model"}
                value={model}
                disabled={!make}
                aria-invalid={invalid("model")}
                onChange={(e) => {
                  setCar({ ...car, model: e.target.value });
                  const def = stockModels(make).find((m) => m.name === e.target.value);
                  if (def) setBody(def.body);
                }}
              >
                <option value="">{make ? "선택" : "제조사를 먼저 고르세요"}</option>
                {stockModels(make).map((m) => <option key={m.name} value={m.name}>{m.ko}</option>)}
                <option value={OTHER}>기타 (직접 입력)</option>
              </select>
            ))}
            {model === OTHER && field("model", "모델 이름 (영어) *", (
              <input name="model" value={car.modelText} onChange={(e) => setCar({ ...car, modelText: e.target.value })} placeholder="예: XC60" aria-invalid={invalid("model")} />
            ))}
            {field("modelCode", "모델코드", text("modelCode", "예: AD, MD, NF"))}
            {field("trim", admin ? "등급 (영어)" : "등급", text("trim", admin ? "예: 2.2 Diesel Prestige" : "예: 2.2 디젤 프레스티지"))}
          </fieldset>

          <fieldset className="bf-box">
            <legend>제원</legend>
            {field("body", "차량 타입 *", (
              <select name="body" value={body} onChange={(e) => setBody(e.target.value)} aria-invalid={invalid("body")}>
                <option value="">선택</option>
                {BODY_KO.map(([v, ko]) => <option key={v} value={v}>{ko}</option>)}
              </select>
            ))}
            {field("year", "연식 *", number("year", "예: 2019"))}
            {field("firstRegistered", "최초 등록일 *", <input name="firstRegistered" defaultValue={start("firstRegistered")} inputMode="numeric" autoComplete="off" maxLength={12} placeholder="예: 20190315" aria-invalid={invalid("firstRegistered")} />)}
            {field("mileageKm", "주행거리 (km) *", number("mileageKm", "예: 84000"))}
            <label className="check bf-check"><input type="checkbox" name="kmNotActual" defaultChecked={initial?.kmNotActual} /> 실제 주행거리가 아닐 수 있음 (손님에게 알립니다)</label>
            {field("engineCc", "배기량 (cc)", number("engineCc", "예: 2199"))}
            {field("fuel", "연료 *", select("fuel", FUEL_KO))}
            {toggle("steering", "핸들 *", STEERING_KO)}
            {field("transmission", "미션 *", select("transmission", TRANS_KO))}
            {toggle("drive", "구동방식", [["", "모름"], ...DRIVE_KO])}
            {field("color", "색상 *", select("color", COLOR_KO))}
            {field("doors", "문 개수", number("doors", "예: 4"))}
            {field("seats", "좌석 수", number("seats", "예: 5"))}
            {field("accident", "사고 이력 *", select("accident", ACCIDENT_KO))}
            <label className="check bf-check"><input type="checkbox" name="inspection" defaultChecked={initial?.inspection} /> 성능·상태 점검기록부가 있습니다</label>
          </fieldset>

          <details className="bf-box bf-more" open={Boolean(admin) || ["manufactured", "engineCode", "engineNo", "weightKg", "grossKg", "loadKg", "lengthCm"].some((k) => errors[k])}>
            <summary>중량 · 크기 · 엔진 번호 (아는 것만)</summary>
            {field("manufactured", "제조 연월", <input name="manufactured" defaultValue={start("manufactured")} inputMode="numeric" autoComplete="off" maxLength={8} placeholder="예: 201903" aria-invalid={invalid("manufactured")} />)}
            {field("engineCode", "엔진 코드", text("engineCode", "예: G4FC"))}
            {field("engineNo", "엔진 번호 (비공개)", text("engineNo", "사이트에 나오지 않습니다"))}
            {field("weightKg", "중량 (kg)", number("weightKg", "예: 1290"))}
            {field("grossKg", "총중량 (kg)", number("grossKg", "예: 1615"))}
            {field("loadKg", "최대 적재량 (kg)", number("loadKg", "화물차만. 예: 1000"))}
            <div className="field" role="group" aria-label="사이즈">
              <span>사이즈 (cm)</span>
              <span className="bf-cell">
                <span className="bf-size" onChange={() => setSize(readSize())}>
                  {number("lengthCm", "길이", "길이 (cm)")}<i>×</i>{number("widthCm", "너비", "너비 (cm)")}<i>×</i>{number("heightCm", "높이", "높이 (cm)")}
                  <output>{volume ? `= ${volume} m³` : "= m³"}</output>
                </span>
                {fault("lengthCm")}{fault("widthCm")}{fault("heightCm")}
              </span>
            </div>
          </details>

          <details className="bf-box bf-more" id="condition" open={openCondition}>
            <summary>컨디션 시트 {initial?.condition ? <span className="badge">작성함</span> : <span className="badge badge--muted">작성 전</span>}</summary>
            <p className="muted">직접 확인한 항목만 누르세요. 누른 항목만 손님에게 보입니다. 한 번 더 누르면 지워집니다.</p>
            {CONDITION.map((c) => toggle(`c_${c.key}`, c.ko, c.choices, true))}
          </details>
        </div>

        <div className="bf-photos">
          <fieldset className="bf-box" ref={photoArea} id="photos">
            <legend>공개 사진 ({photos.length}/{MAX_PHOTOS})</legend>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {photos[0]?.preview ? <img className="bf-photos__main" src={photos[0].preview} alt="대표 사진" /> : <p className="bf-photos__main bf-photos__empty">첫 사진이 대표 사진이 됩니다</p>}
            {photos.length < MAX_PHOTOS && (
              <label className="btn bf-blue bf-upload">
                ⬆ 사진 업로드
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
            )}
            {photos.length > 0 && (
              <div className={`plate-bar${scanned ? " plate-bar--on" : ""}`} role="status">
                {uploading ? (
                  <span>{scanned ? "번호판을 찾는 중…" : "사진을 준비하는 중…"} {photos.filter((p) => !working(p)).length}/{photos.length}</span>
                ) : scanned || covered > 0 ? (
                  <span>번호판 가린 사진: <strong>{covered}장</strong>. {scanned && covered > 0 ? <strong className="plate-bar__todo">아직 저장 전입니다.</strong> : "사진을 한번 확인해 주세요."}</span>
                ) : null}
                {!uploading && initial && unchecked.some((p) => typeof p.source === "string" && p.plates === undefined) && (
                  <button type="button" className="btn btn--ghost btn--sm" onClick={scan}>번호판 자동으로 가리기</button>
                )}
                {!uploading && scanned && covered > 0 && <button type="submit" className="btn btn--accent" disabled={pending}>{pending ? "저장하는 중…" : "가린 사진 저장하기"}</button>}
              </div>
            )}
            {missed > 0 && (
              <p className="field__error">
                {missed}장은 번호판을 자동으로 확인하지 못했습니다. 사진 아래 &lsquo;번호판&rsquo;을 눌러 직접 가리거나{" "}
                <button type="button" className="btn btn--ghost btn--sm" onClick={scan}>다시 찾기</button>
              </p>
            )}
            {skipped > 0 && <p className="field__error">{MAX_PHOTOS}장까지만 올릴 수 있어서 {skipped}장은 뺐습니다.</p>}
            {!uploading && photos.some((p) => p.failed) && (
              <p className="field__error">
                {photos.filter((p) => p.failed).length}장을 올리지 못했습니다.{" "}
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => void prepareAll(photos.filter((p) => p.failed))}>다시 올리기</button>
              </p>
            )}
            {fault("photos")}
            <ul className="stock-photos">
              {photos.map((p, i) => (
                <li key={p.id} className={p.failed ? "is-failed" : working(p) ? "is-loading" : ""}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.preview ? <img src={p.preview} alt={`사진 ${i + 1}`} loading="lazy" /> : <span className="stock-photos__blank" />}
                  {p.name && <input type="hidden" name="photos" value={p.name} />}
                  <span className="stock-photos__state">{p.failed ? "실패" : working(p) ? "준비 중" : [i === 0 && "대표", p.plates?.length && "번호판 가림"].filter(Boolean).join(" · ")}</span>
                  <span className="stock-photos__actions">
                    {i > 0 && p.name && <button type="button" onClick={() => setPhotos((all) => [all.find((x) => x.id === p.id) ?? p, ...all.filter((x) => x.id !== p.id)])}>대표로</button>}
                    {!working(p) && <button type="button" onClick={() => setEditId(p.id)}>번호판</button>}
                    <button type="button" onClick={() => setPhotos((all) => all.filter((x) => x.id !== p.id))}>삭제</button>
                  </span>
                </li>
              ))}
            </ul>
            <p className="muted">앞·뒤·옆·실내·계기판·엔진룸·하부를 올려 주세요. <strong>번호판은 자동으로 가립니다.</strong> 빠진 곳은 사진 아래 &lsquo;번호판&rsquo;을 눌러 직접 가려 주세요. 차대번호는 가리지 않아도 됩니다.</p>
            {editing && (
              <PlateEditor
                key={editing.id}
                src={editSrc}
                plates={editing.plates ?? []}
                onClose={() => setEditId(null)}
                onSave={(plates) => {
                  setEditId(null);
                  void prepareAll([{ ...editing, plates }]);
                }}
              />
            )}
          </fieldset>
          {admin && initial && <DocBox id={initial.id} docs={initial.docs ?? []} />}
        </div>

        <div className="bf-side" id="sale">
          {admin && initial && <StatusBox l={initial} owner={admin.owner} leaving={() => !(dirty.current || unsaved) || confirm("저장하지 않은 수정 내용은 사라집니다. 상태만 바꿀까요?")} />}

          <fieldset className="bf-box">
            <legend>{admin ? "가격 · 재고 장소" : "가격 (사이트에 공개하지 않습니다)"}</legend>
            {field("dealerPriceManwon", "희망가 (만원) *", number("dealerPriceManwon", "예: 1250"))}
            {field("discountManwon", "할인가능 금액 (만원)", number("discountManwon", "예: 50"))}
            {admin && field("priceUsd", "판매가격 (USD) *", (
              <>
                <input name="priceUsd" className="bf-price" inputMode="numeric" autoComplete="off" value={shownPrice} onChange={(e) => setPrice(e.target.value)} placeholder="희망가를 적으면 자동으로 나옵니다" aria-invalid={invalid("priceUsd")} />
                {manwon > 0 && (
                  <span className={shownPrice && gap < 0 ? "field__error" : "bf-note"}>
                    {gap === admin.addUsd ? `자동 가격: 희망가 ${usd(costUsd)} + ${usd(admin.addUsd)}` : shownPrice && Number.isFinite(gap) ? `희망가 ${usd(costUsd)}보다 ${usd(gap)} ${gap < 0 ? "쌉니다" : "비쌉니다"}` : `희망가는 약 ${usd(costUsd)}입니다`}
                  </span>
                )}
                {manwon > 0 && gap !== admin.addUsd && <button type="button" className="btn btn--ghost btn--sm" onClick={() => setPrice(null)}>{`자동 가격 ${usd(auto)} 넣기`}</button>}
                <span className={admin.live ? "bf-note" : "field__error"}>{`${admin.live ? "" : "⚠ 오늘 환율을 받지 못했습니다. "}1달러 = ${admin.rate.toLocaleString("ko-KR")}원`}</span>
                {initial?.wasPriceUsd ? <span className="bf-note">{`사이트에 할인 표시 중: ${usd(initial.wasPriceUsd)} → ${usd(initial.priceUsd ?? 0)}`}</span> : null}
              </>
            ))}
            {field("region", "재고 장소 *", select("region", REGION_KO))}
            {field("saleType", "매매유형 *", select("saleType", SALE_KO))}
            {field("plate", "차량번호 (비공개)", text("plate", "예: 12가3456"))}
          </fieldset>

          {admin && (
            <fieldset className="bf-box">
              <legend>고객들에게 <small>사이트에 나옵니다. 영어로 적어 주세요.</small></legend>
              <textarea name="note" defaultValue={start("note")} rows={4} maxLength={1000} placeholder="예: Good condition. New tyres in 2026. Ready to ship from Incheon." aria-label="고객들에게" aria-invalid={invalid("note")} />
              {fault("note")}
              {field("promo", "안내 문구", select("promo", PROMO_KO, "없음"))}
              {field("video", "비디오 링크", text("video", "유튜브 주소"))}
            </fieldset>
          )}

          <fieldset className="bf-box" id="options">
            <legend>악세서리 · 옵션</legend>
            {tiles("options", OPTION_KO, initial?.options)}
          </fieldset>

          <fieldset className="bf-box">
            <legend>특이정보 <b className="req" aria-hidden="true">*</b></legend>
            <p className="muted">해당하는 항목을 모두 눌러 주세요. 사이트에서 손님에게 그대로 알립니다.</p>
            {tiles("history", HISTORY_KO, initial?.history, "모두 해당 없음")}
            {fault("history")}
          </fieldset>

          <fieldset className="bf-box">
            <legend>알려진 하자 <b className="req" aria-hidden="true">*</b></legend>
            <p className="muted">분쟁을 막으려고 손님에게 미리 알립니다. 하자가 있는 곳은 사진도 올려 주세요.</p>
            {tiles("defects", DEFECT_KO, initial?.defects, "알려진 하자 없음")}
            {fault("defects")}
          </fieldset>

          <fieldset className="bf-box">
            <legend>{admin ? "메모" : "회사에 전할 말"} <small>사이트에 나오지 않습니다.</small></legend>
            <textarea name="memo" defaultValue={start("memo")} rows={3} placeholder="사고 부위, 압류·저당, 스마트키 개수 등" aria-label="메모" aria-invalid={invalid("memo")} />
            {fault("memo")}
            {admin && field("adminMemo", "회사 메모 (딜러도 못 봄)", text("adminMemo", "최대 200자"))}
          </fieldset>
        </div>
      </div>

      {!initial && <label className="check stock-consent">
        <input type="checkbox" name="consent" aria-invalid={invalid("consent")} />
        <span>이 차를 팔 권한이 있고 내용이 사실입니다. 사진과 차량 정보(차대번호 포함)를 IM MOTOR GROUP 사이트에 올리는 데 동의합니다. *</span>
      </label>}
      {errors.consent && <p className="field__error">{errors.consent}</p>}

      {/* 첫 단추는 언제나 '저장만'이다: 칸에서 엔터를 쳐도 사이트에 올라가지 않는다 */}
      <div className="bf-save">
        {!admin ? (
          <button type="submit" className="btn btn--accent btn--lg btn--block" disabled={pending || uploading}>{busyLabel ?? (initial ? "수정 저장하기" : "매물 등록하기")}</button>
        ) : (
          <>
            {busyLabel && <span className="bf-save__busy" role="status">{busyLabel}</span>}
            <button type="submit" name="op" value="save" className="btn btn--lg bf-green" disabled={pending || uploading}>{initial ? "저장" : "승인 대기로 저장"}</button>
            {(!status || status === "pending" || status === "rejected") && <button type="submit" name="op" value="approve" className="btn btn--lg btn--accent" disabled={pending || uploading}>{initial ? "승인하고 사이트에 게시" : "등록하고 사이트에 게시"}</button>}
          </>
        )}
      </div>
    </form>
  );
}
