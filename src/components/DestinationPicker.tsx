"use client";

import { DESTINATIONS, destLabel } from "@/lib/shipping";
import { useDestination } from "@/lib/useDestination";

/** "총액 표시 목적지" 선택. 고르면 모든 차량 카드에 운임 포함 총액이 표시된다. */
export function DestinationPicker({ compact = false }: { compact?: boolean }) {
  const [dest, setDest] = useDestination();
  return (
    <label className={compact ? "dest-picker dest-picker--compact" : "dest-picker"}>
      <span>Show total price delivered to</span>
      <select value={dest} onChange={(e) => setDest(e.target.value)}>
        <option value="">Select your port</option>
        {DESTINATIONS.map((d) => <option key={d.id} value={d.id}>{destLabel(d)}</option>)}
      </select>
    </label>
  );
}
