// 첫 화면 "차 찾기" 그림: 차종 6가지와 조건 4가지. 색은 로고 색만 쓴다.
import { BLUE, Car, MID, NAVY, RED, SKY, Suv } from "./StepArt";

const Wheels = ({ at, y = 37 }: { at: number[]; y?: number }) => (
  <>{at.map((cx) => <g key={cx}><circle cx={cx} cy={y} r="9.500" fill={NAVY} /><circle cx={cx} cy={y} r="4" fill="#fff" /></g>)}</>
);

const BODY: Record<string, React.ReactNode> = {
  sedan: <Car x={0} y={0} />,
  suv: <Suv x={0} y={0} fill={BLUE} />,
  hatchback: (
    <>
      <path d="M13 38c-3 0-5-2-5-5V21c0-3 1-5 2-7l4-9c2-4 4-5 8-5h30c5 0 9 2 12 5l11 10 12 2c5 1 9 5 9 9v7c0 3-2 5-5 5z" fill={RED} />
      <path d="m17 15 4-8c1-2 2-3 5-3h17v11zM47 4h5c3 0 6 1 8 3l9 8H47z" fill="#fff" />
      <path d="M92 22c2 1 4 3 4 5h-6v-5z" fill="#ffd9a0" />
      <Wheels at={[28, 77]} />
    </>
  ),
  van: (
    <>
      <path d="M5 39c-3 0-5-2-5-5V3c0-4 3-7 7-7h60c5 0 9 2 12 6l12 15 8 3c3 1 5 4 5 7v7c0 3-2 5-5 5z" fill={BLUE} />
      <path d="M7 2h19v13H7zM30 2h19v13H30zM53 2h13c3 0 6 1 8 4l8 9H53z" fill="#fff" />
      <path d="M99 23c3 1 4 3 4 6h-7v-6z" fill="#ffd9a0" />
      <Wheels at={[22, 82]} />
    </>
  ),
  truck: (
    <>
      <path d="M0 9h61v22H0z" fill={MID} /><path d="M10 9h4v22h-4zM29 9h4v22h-4zM48 9h4v22h-4z" fill="#fff" opacity=".7" />
      <path d="M0 31h104v7H0z" fill={NAVY} />
      <path d="M65 38V1c0-3 2-5 5-5h15c5 0 8 2 10 6l7 14c1 2 2 4 2 6v12c0 2-2 4-4 4z" fill={RED} />
      <path d="M71 2h13c3 0 4 1 5 3l6 12H71z" fill="#fff" /><path d="M99 24c3 0 5 1 5 4h-6v-4z" fill="#ffd9a0" />
      <Wheels at={[21, 84]} />
    </>
  ),
  coupe: (
    <>
      <path d="M5 38c-3 0-5-2-5-5v-6c0-4 2-7 6-8l17-4 17-9c5-3 9-4 14-4h5c6 0 10 2 15 5l12 8 11 3c4 1 7 4 7 8v7c0 3-2 5-5 5z" fill={BLUE} />
      <path d="m32 16 12-6c3-2 6-3 10-3v9zM58 7h1c5 0 8 1 12 4l7 5H58z" fill="#fff" />
      <path d="M100 23c2 1 4 3 4 5h-7v-5z" fill="#ffd9a0" />
      <Wheels at={[23, 82]} />
    </>
  ),
};

export function BodyArt({ type }: { type: string }) {
  return (
    <svg viewBox="-6 -8 116 62" width="116" height="62" aria-hidden="true" focusable="false">
      <path d="M-2 48.500h108" stroke={MID} strokeWidth="3" strokeLinecap="round" />
      {BODY[type] ?? BODY.sedan}
    </svg>
  );
}

const FILTER = {
  price: <><path d="M28 8h14a6 6 0 0 1 6 6v14L28 48a5 5 0 0 1-7 0L8 35a5 5 0 0 1 0-7z" fill={RED} /><circle cx="39" cy="17" r="4" fill="#fff" /><path d="M31 24c-3-2-8-1-8 2s8 3 8 6-5 4-9 2M27 21v17" transform="rotate(8 27 30)" fill="none" stroke="#fff" strokeWidth="2.800" strokeLinecap="round" /></>,
  mileage: <><path d="M6 38a22 22 0 1 1 44 0z" fill={BLUE} /><path d="M14 36a14 14 0 0 1 28 0" fill="none" stroke="#fff" strokeWidth="3.500" strokeDasharray="1 6" strokeLinecap="round" /><path d="m28 37 10-12" stroke="#ffd166" strokeWidth="4" strokeLinecap="round" /><circle cx="28" cy="37" r="5" fill="#fff" /><path d="M6 42h44v5H6z" fill={NAVY} /></>,
  year: <><rect x="8" y="11" width="40" height="37" rx="6" fill="#fff" stroke={BLUE} strokeWidth="3" /><path d="M8 17a6 6 0 0 1 6-6h28a6 6 0 0 1 6 6v6H8z" fill={BLUE} /><path d="M18 6v9M38 6v9" stroke={NAVY} strokeWidth="4" strokeLinecap="round" /><path d="m19 35 6 6 12-12" fill="none" stroke={RED} strokeWidth="4.500" strokeLinecap="round" strokeLinejoin="round" /></>,
  fuel: <><path d="M37 20h4a4 4 0 0 1 4 4v14a3.500 3.500 0 0 0 7 0V19l-7-8" fill="none" stroke={NAVY} strokeWidth="3.500" strokeLinecap="round" strokeLinejoin="round" /><rect x="10" y="7" width="27" height="38" rx="5" fill={RED} /><rect x="15" y="13" width="17" height="11" rx="2" fill="#fff" /><path d="M6 45h35v5H6z" fill={NAVY} /><path d="M23.500 28c3 4 5 6 5 8.500a5 5 0 0 1-10 0c0-2.500 2-4.500 5-8.500z" fill="#fff" /></>,
} as const;

export function FilterArt({ name }: { name: keyof typeof FILTER }) {
  return (
    <svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false">
      <rect width="56" height="56" rx="14" fill={SKY} />
      <g transform="translate(5.600 5.600) scale(.8)">{FILTER[name]}</g>
    </svg>
  );
}
