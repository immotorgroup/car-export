"use client";

export function PrintButton() {
  return (
    <button type="button" className="text-link print-btn" onClick={() => window.print()}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z" /></svg>
      <span>Print</span>
    </button>
  );
}
