import Image from "next/image";

/** 나라 이름과 짧은 설명이 붙은 사진 카드 (실제 선적·현지 방문) */
export function PhotoCards({ items }: { items: readonly { place: string; note: string; img: string }[] }) {
  return (
    <ul className="photo-cards">
      {items.map((p) => (
        <li key={p.img}>
          <Image src={p.img} alt={p.note} width={720} height={540} sizes="(max-width: 640px) 50vw, 25vw" />
          <strong>{p.place}</strong>
          <p>{p.note}</p>
        </li>
      ))}
    </ul>
  );
}
