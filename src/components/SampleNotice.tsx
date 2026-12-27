import Link from "next/link";
import { isSampleInventory } from "@/lib/inventory";

/**
 * 예시 재고(seed)일 때만 보이는 안내.
 * 실재고(INVENTORY_PROVIDER)를 연결하면 자동으로 사라진다.
 */
export function SampleNotice() {
  if (!isSampleInventory()) return null;
  return (
    <p className="notice notice--info sample-notice" role="note">
      <strong>Example listings</strong>
      <span>These cars show typical models and price levels. They are not cars in stock. We quote real cars available in Korea now.</span>
      <Link href="/contact">Tell us what you want →</Link>
    </p>
  );
}
