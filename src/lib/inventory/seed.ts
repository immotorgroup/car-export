import "server-only";
import { LABELS, MAKES, TRANSMISSIONS, baseName } from "../catalog";
import { createListProvider } from "./list-provider";
import { vehicleSlug, type Vehicle } from "./types";

// 결정적 난수로 만든 샘플 재고 600대. 외부 API 키 없이 개발·데모할 때 쓴다.

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COLORS = ["White", "Black", "Silver", "Gray", "Blue", "Red", "Pearl White", "Dark Gray"];
const OPTIONS = [
  "Navigation", "Rear camera", "360° camera", "Sunroof", "Leather seats", "Heated seats",
  "Ventilated seats", "Smart key", "Adaptive cruise control", "Lane keeping assist",
  "Blind spot monitor", "Power tailgate", "Apple CarPlay / Android Auto", "LED headlamps",
];
const LOCATIONS = ["Incheon", "Seoul", "Gyeonggi"];

function generate(count: number): Vehicle[] {
  const rnd = mulberry32(20261214);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)];
  const allModels = MAKES.flatMap((make) => make.models.map((model) => ({ make, model })));
  const now = Date.UTC(2026, 11, 14);
  const out: Vehicle[] = [];

  for (let i = 0; i < count; i++) {
    const { make, model } = pick(allModels);
    const year = model.years[0] + Math.floor(rnd() * (model.years[1] - model.years[0] + 1));
    const age = 2026 - year;
    const fuel = pick(model.fuels);
    const mileageKm = Math.round((age * (9000 + rnd() * 14000) + rnd() * 8000) / 100) * 100;
    const depreciation = Math.max(0.18, 0.88 ** age - mileageKm / 1_500_000);
    const priceUsd = Math.max(1500, Math.round((model.basePrice * depreciation * (0.9 + rnd() * 0.2)) / 50) * 50);
    const engineCc = fuel === "electric" ? 0 : pick(model.engineCc.filter((c) => c > 0)) ?? 1998;
    const trans = model.body === "truck" && rnd() < 0.4 ? "manual" : TRANSMISSIONS[0];
    const trim = pick(model.trims);
    const id = `KA${10001 + i}`;
    const drive =
      model.body === "suv" || model.body === "truck"
        ? rnd() < 0.5 ? "AWD" : model.body === "truck" ? "RWD" : "FWD"
        : make.origin === "imported" && rnd() < 0.5 ? "RWD" : "FWD";
    const base = { id, year, makeSlug: make.slug, modelSlug: model.slug, trim };

    out.push({
      ...base,
      slug: vehicleSlug(base),
      make: baseName(make.name),
      model: baseName(model.name),
      mileageKm,
      priceUsd,
      fuel: LABELS.fuel[fuel],
      transmission: LABELS.transmission[trans],
      body: LABELS.body[model.body],
      color: pick(COLORS),
      engineCc,
      seats: model.seats,
      drive,
      accidentFree: rnd() < 0.7,
      options: OPTIONS.filter(() => rnd() < 0.45),
      location: pick(LOCATIONS),
      listedAt: new Date(now - Math.floor(rnd() * 60) * 86_400_000).toISOString(),
      photos: [],
      status: "available",
      sample: true,
    });
  }
  return out;
}

let cache: Vehicle[] | null = null;

export const seedProvider = createListProvider("seed", async () => (cache ??= generate(600)));
