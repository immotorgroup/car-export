"use client";

import { useEffect, useState } from "react";
import type { MakeOption, ModelOption } from "@/lib/inventory/types";

interface Props {
  makes: MakeOption[];
  make?: string;
  model?: string;
  /** 서버에서 미리 받은, 선택된 제조사의 모델 목록 */
  initialModels: ModelOption[];
}

/** 제조사를 고르면 해당 제조사의 모델 목록을 불러오는 연동 셀렉트. */
export function MakeModelSelect({ makes, make, model, initialModels }: Props) {
  const [selectedMake, setSelectedMake] = useState(make ?? "");
  const [models, setModels] = useState<ModelOption[]>(initialModels);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selectedMake) return setModels([]);
    if (selectedMake === make) return setModels(initialModels);
    const ctrl = new AbortController();
    setLoading(true);
    fetch(`/api/models?make=${encodeURIComponent(selectedMake)}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : []))
      .then((list: ModelOption[]) => setModels(list))
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => ctrl.abort();
  }, [selectedMake, make, initialModels]);

  const groups = [
    { label: "Korean", items: makes.filter((m) => m.group === "korean") },
    { label: "Imported", items: makes.filter((m) => m.group === "imported") },
  ].filter((g) => g.items.length);

  return (
    <>
      <label className="field">
        <span>Brand</span>
        <select name="make" value={selectedMake} onChange={(e) => setSelectedMake(e.target.value)}>
          <option value="">All brands</option>
          {groups.map((g) => (
            <optgroup key={g.label} label={g.label}>
              {g.items.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Model</span>
        <select
          name="model"
          key={`${selectedMake}:${models.length}`}
          defaultValue={selectedMake === make ? model ?? "" : ""}
          disabled={!models.length}
          aria-busy={loading}
        >
          <option value="">{loading ? "Loading…" : models.length ? "All models" : "Select a brand first"}</option>
          {models.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}
        </select>
      </label>
    </>
  );
}
