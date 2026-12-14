"use client";

import { useState } from "react";
import { MAKES } from "@/lib/catalog";

/** 제조사를 고르면 모델 목록이 바뀌는 연동 셀렉트. */
export function MakeModelSelect({ make, model }: { make?: string; model?: string }) {
  const [selectedMake, setSelectedMake] = useState(make ?? "");
  const models = MAKES.find((m) => m.slug === selectedMake)?.models ?? [];

  return (
    <>
      <label className="field">
        <span>Make</span>
        <select name="make" value={selectedMake} onChange={(e) => setSelectedMake(e.target.value)}>
          <option value="">All makes</option>
          <optgroup label="Korean">
            {MAKES.filter((m) => m.origin === "korean").map((m) => (
              <option key={m.slug} value={m.slug}>{m.name}</option>
            ))}
          </optgroup>
          <optgroup label="Imported">
            {MAKES.filter((m) => m.origin === "imported").map((m) => (
              <option key={m.slug} value={m.slug}>{m.name}</option>
            ))}
          </optgroup>
        </select>
      </label>
      <label className="field">
        <span>Model</span>
        <select
          name="model"
          key={selectedMake}
          defaultValue={selectedMake === make ? model ?? "" : ""}
          disabled={!models.length}
        >
          <option value="">{models.length ? "All models" : "Select a make first"}</option>
          {models.map((m) => (
            <option key={m.slug} value={m.slug}>{m.name}</option>
          ))}
        </select>
      </label>
    </>
  );
}
