/** 사진 속 번호판을 찾아 가린다. 전부 브라우저 안에서 하므로 비용이 없고, 가리기 전 사진을 서버로 보내지 않는다. */

/** 사진 크기를 1로 본 위치 */
export interface PlateBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

type Picture = ImageBitmap | HTMLCanvasElement;
type Raw = [number, number, number, number, number];

const SIZE = 640;
/** 이보다 낮으면 실내 등받이 같은 것을 번호판으로 잘못 가린다 (실제 매물 사진으로 맞춘 값) */
const MIN_SCORE = 0.55;
/** 찾는 프로그램(약 5MB로 압축 + 모델 8MB)을 처음 받는 시간까지 */
const TIMEOUT = 90_000;

let worker: Worker | null = null;
let nextId = 0;
const waiting = new Map<number, { ok: (boxes: Raw[]) => void; fail: (e: Error) => void }>();

function stop(reason: string) {
  worker?.terminate();
  worker = null;
  for (const w of waiting.values()) w.fail(new Error(reason));
  waiting.clear();
}

function engine(): Worker {
  if (worker) return worker;
  worker = new Worker("/plate/worker.js", { type: "module" });
  worker.onerror = () => stop("worker");
  worker.onmessage = ({ data }: MessageEvent<{ id: number; boxes?: Raw[]; error?: string }>) => {
    const w = waiting.get(data.id);
    waiting.delete(data.id);
    if (data.boxes) w?.ok(data.boxes);
    // 실행 파일을 받다가 끊겼을 수 있으므로 다음 사진은 처음부터 다시 받게 한다
    else if (w) {
      w.fail(new Error(data.error));
      stop("engine");
    }
  };
  return worker;
}

export async function findPlates(picture: Picture): Promise<PlateBox[]> {
  const scale = SIZE / Math.max(picture.width, picture.height);
  const w = Math.round(picture.width * scale);
  const h = Math.round(picture.height * scale);
  const left = Math.floor((SIZE - w) / 2);
  const top = Math.floor((SIZE - h) / 2);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "rgb(114,114,114)";
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(picture, left, top, w, h);
  const pixels = ctx.getImageData(0, 0, SIZE, SIZE).data;

  const boxes = await new Promise<Raw[]>((ok, fail) => {
    const id = nextId++;
    const timer = setTimeout(() => waiting.has(id) && stop("timeout"), TIMEOUT);
    waiting.set(id, {
      ok: (b) => { clearTimeout(timer); ok(b); },
      fail: (e) => { clearTimeout(timer); fail(e); },
    });
    engine().postMessage({ id, pixels }, [pixels.buffer]);
  });

  return boxes.filter((b) => b[4] >= MIN_SCORE).map(([x1, y1, x2, y2]) => {
    // 글자 끝이 남지 않게 조금 넉넉히 가린다
    const padX = (x2 - x1) * 0.04;
    const padY = (y2 - y1) * 0.06;
    const l = Math.max(0, x1 - padX - left) / w;
    const t = Math.max(0, y1 - padY - top) / h;
    return { x: l, y: t, w: Math.min(1, (x2 + padX - left) / w) - l, h: Math.min(1, (y2 + padY - top) / h) - t };
  });
}

let logo: Promise<HTMLImageElement> | undefined;
const loadLogo = () =>
  (logo ??= new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => {
      logo = undefined;
      fail(new Error("logo"));
    };
    img.src = "/brand/im-logo.svg";
  }));

/** 번호판 자리를 im 로고판으로 덮는다. 흐리게만 하면 숫자를 되살릴 수 있어 완전히 칠한다. */
export async function drawCovers(ctx: CanvasRenderingContext2D, plates: PlateBox[]): Promise<void> {
  if (!plates.length) return;
  const { width, height } = ctx.canvas;
  const mark = await loadLogo().catch(() => null);
  for (const p of plates) {
    const [x, y, w, h] = [p.x * width, p.y * height, p.w * width, p.h * height];
    ctx.fillStyle = "#f4f6fd";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.12);
    ctx.fill();
    if (!mark) continue;
    const ratio = mark.naturalWidth / mark.naturalHeight;
    const lh = Math.min(h * 0.62, (w * 0.7) / ratio);
    ctx.drawImage(mark, x + (w - lh * ratio) / 2, y + (h - lh) / 2, lh * ratio, lh);
  }
}
