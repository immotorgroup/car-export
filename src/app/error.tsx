"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container prose" role="alert">
      <h1>Something went wrong</h1>
      <p>Our inventory service may be temporarily unavailable. Please try again in a moment.</p>
      <p>
        <button type="button" className="btn btn--primary" onClick={reset}>Try again</button>{" "}
        <Link href="/contact" className="btn btn--ghost">Contact us</Link>
      </p>
    </div>
  );
}
