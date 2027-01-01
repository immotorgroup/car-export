"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { addRecent, forgetSaved, useRecent, useSaved, type RecentCar } from "@/lib/saved";

const Heart = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
    <path d="M12 20.5 4.2 12.8a5 5 0 0 1 7.1-7.1l.7.8.7-.8a5 5 0 0 1 7.1 7.1z" />
  </svg>
);

/** 차를 찜하는 하트 버튼 */
export function SaveButton({ id, title, withText }: { id: string; title: string; withText?: boolean }) {
  const [ids, toggle] = useSaved();
  const on = ids.includes(id);
  return (
    <button type="button" className={`save${withText ? " save--text" : ""}${on ? " is-on" : ""}`} aria-pressed={on} aria-label={withText ? undefined : `Save ${title}`} onClick={() => toggle(id)}>
      <Heart on={on} />
      {withText && <span key={String(on)}>{on ? "Saved" : "Save this car"}</span>}
    </button>
  );
}

/** 머리글의 찜 목록 링크 */
export function SavedLink() {
  const [ids] = useSaved();
  return (
    <Link href="/saved" className="saved-link" aria-label={`Saved cars (${ids.length})`}>
      <Heart on={ids.length > 0} />
      {ids.length > 0 && <span className="saved-link__count notranslate" translate="no">{ids.length}</span>}
    </Link>
  );
}

/** /saved 주소에 내 찜 목록을 붙인다. 받은 목록(남의 링크)을 보고 있을 때는 바꾸지 않는다. */
export function SavedSync({ shown, gone }: { shown: string; gone: string }) {
  const [ids] = useSaved();
  const router = useRouter();
  const mine = ids.join(",");
  const before = useRef<string | null>(null);
  useEffect(() => { if (gone) forgetSaved(gone.split(",")); }, [gone]);
  useEffect(() => {
    const own = shown === "" || shown === before.current;
    if (own && mine !== shown) router.replace(mine ? `/saved?ids=${mine}` : "/saved", { scroll: false });
    before.current = mine;
  }, [mine, shown, router]);
  return null;
}

export function TrackView({ car }: { car: RecentCar }) {
  const { id, slug, title, photo } = car;
  useEffect(() => addRecent({ id, slug, title, photo }), [id, slug, title, photo]);
  return null;
}

/** 최근 본 차. 처음 온 손님에게는 아무것도 보이지 않는다. */
export function RecentlyViewed({ except }: { except?: string }) {
  const cars = useRecent().filter((c) => c.id !== except).slice(0, 6);
  if (!cars.length) return null;
  return (
    <section className="container section recent" aria-labelledby="recent-heading">
      <h2 id="recent-heading">Recently viewed</h2>
      <ul className="recent__list">
        {cars.map((c) => (
          <li key={c.id}>
            <Link href={`/vehicle/${c.slug}`} prefetch={false}>
              <span className="recent__photo">{c.photo?.startsWith("/") && <Image src={c.photo} alt="" fill sizes="180px" style={{ objectFit: "cover" }} />}</span>
              <span className="notranslate" translate="no">{c.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
