import Link from "next/link";

/**
 * 예시 재고 안내. 예시 차량을 보여주는 화면에서만 쓴다.
 * 실제 매물이 등록되면 자동으로 사라진다.
 */
export function SampleNotice() {
  return (
    <p className="notice notice--info sample-notice" role="note">
      <strong>Example listings</strong>
      <span>These cars show typical models and price levels. They are not cars in stock. We quote real cars available in Korea now.</span>
      <Link href="/contact">Tell us what you want →</Link>
    </p>
  );
}
