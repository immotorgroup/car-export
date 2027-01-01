// 한국에서 부르는 차 이름 → 해외에서 부르는 이름. 해외 손님은 "Avante"가 아니라 "Elantra"로 찾는다.
// "|" 앞 = 차 이름 옆에 괄호로 보여 준다, 뒤 = 검색할 때만 쓴다. 열쇠는 모델 주소(slug).
const NAMES: Record<string, string> = {
  avante: "Elantra", grandeur: "Azera", starex: "H-1|Starex H1 i800", "porter-2": "H-100|Porter 2 H100", verna: "Accent", maxcruz: "Santa Fe XL|Grand Santa Fe", veracruz: "ix55", click: "Getz", tuscani: "Tiburon|Coupe",
  mighty: "|HD65 HD72 HD78", solati: "H350",
  morning: "Picanto", k3: "Cerato|Forte", k5: "Optima", k7: "Cadenza", k9: "Quoris|K900", mohave: "Borrego", pride: "Rio", carnival: "Sedona|Grand Carnival", carens: "Rondo", lotze: "|Optima Magentis", "bongo-3": "|Bongo 3 K2500 K2700 K2900 Frontier",
  lacetti: "|Optra Nubira", winstorm: "Captiva", tosca: "Epica", matiz: "|Spark", alpheon: "LaCrosse", sm3: "|Fluence Almera", sm5: "|Latitude", sm6: "Talisman", qm3: "Captur", qm5: "Koleos", qm6: "Koleos", xm3: "Arkana",
  "korando-turismo": "|Rodius Stavic", "korando-sports": "|Actyon Sports", "rexton-sports": "|Musso",
};
const part = (slug: string, i: 0 | 1) => NAMES[slug]?.split("|")[i] ?? "";

/** "Avante" → "Avante (Elantra)". 해외 이름이 없거나 이미 적혀 있으면 그대로 */
export function exportName(modelSlug: string, model: string): string {
  const name = part(modelSlug, 0);
  return !name || model.toLowerCase().includes(name.toLowerCase()) ? model : `${model.replace(/\s*\(.*\)$/, "")} (${name})`;
}

/** 검색에 쓰는 다른 이름 전부 */
export const searchNames = (modelSlug: string) => `${part(modelSlug, 0)} ${part(modelSlug, 1)}`.trim();
