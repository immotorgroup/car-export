// 구매 방법 그림. 글자 대신 그림으로 이해하게 하는 것이 목적이라, 같은 빨간 차가 1단계부터 7단계까지 따라간다.
// 그림 안에는 글자를 넣지 않는다(8개 언어). 색은 로고 색만 쓴다.

export const RED = "#e5323e", BLUE = "#1a35c8", NAVY = "#0f1e5c", SKY = "#e9eefd", MID = "#b9c6f7", LINE = "#dbe0f0";

/** 옆에서 본 승용차. 바퀴 아래가 y=46, 폭 104 */
export function Car({ x, y, s = 1, fill = RED }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M5 38c-3 0-5-2-5-5v-6c0-4 3-7 7-8l15-3 13-11c3-3 7-4 11-4h17c5 0 9 2 12 5l11 10 10 2c5 1 8 5 8 9v6c0 3-2 5-5 5z" fill={fill} />
      <path d="M29 16 39 7c2-2 5-3 8-3h4v12zM56 4h8c3 0 6 1 8 3l9 9H56z" fill="#fff" />
      <path d="M100 22c2 1 3 3 3 5h-6v-5z" fill="#ffd9a0" />
      <path d="M1 25h5v4H0c0-2 0-3 1-4Z" fill="#fff" opacity=".7" />
      {[23, 82].map((cx) => <g key={cx}><circle cx={cx} cy="37" r="9.5" fill={NAVY} /><circle cx={cx} cy="37" r="4" fill="#fff" /></g>)}
    </g>
  );
}

const Check = ({ x, y, r = 10, fill = BLUE }: { x: number; y: number; r?: number; fill?: string }) => (
  <g transform={`translate(${x} ${y})`}><circle r={r} fill={fill} /><path d={`M${-r * 0.45} 0 ${-r * 0.1} ${r * 0.36} ${r * 0.5} ${-r * 0.36}`} fill="none" stroke="#fff" strokeWidth={r * 0.26} strokeLinecap="round" strokeLinejoin="round" /></g>
);
const Sea = ({ y }: { y: number }) => (
  <>
    <path d={`M0 ${y}c20-8 40-8 60 0s40 8 60 0 40-8 60 0 40 8 60 0V160H0Z`} fill={BLUE} />
    <path d={`M0 ${y + 12}c20-8 40-8 60 0s40 8 60 0 40-8 60 0 40 8 60 0`} fill="none" stroke="#fff" strokeWidth="2" opacity=".45" />
  </>
);
const Cloud = ({ x, y }: { x: number; y: number }) => <path transform={`translate(${x} ${y})`} d="M8 16a8 8 0 0 1 1-16 11 11 0 0 1 20 3 7 7 0 0 1 1 13z" fill="#fff" />;
const Paper = ({ x, y, w = 62, h = 80, children }: { x: number; y: number; w?: number; h?: number; children?: React.ReactNode }) => (
  <g transform={`translate(${x} ${y})`}><rect width={w} height={h} rx="6" fill="#fff" stroke={MID} strokeWidth="2" />{children}</g>
);
const Rows = ({ x, y, w, n, gap = 10 }: { x: number; y: number; w: number; n: number; gap?: number }) => (
  <>{Array.from({ length: n }, (_, i) => <rect key={i} x={x} y={y + i * gap} width={i % 2 ? w * 0.7 : w} height="4" rx="2" fill={MID} />)}</>
);

const ART = {
  // 화면에서 차를 고르는 모습
  choose: (
    <>
      <rect x="42" y="18" width="156" height="104" rx="10" fill={NAVY} />
      <rect x="49" y="25" width="142" height="90" rx="5" fill="#fff" />
      <path d="M26 122h188l-8 14H34z" fill={MID} />
      <rect x="57" y="33" width="92" height="12" rx="6" fill={SKY} />
      <circle cx="65" cy="39" r="3" fill="none" stroke={BLUE} strokeWidth="1.8" /><path d="m67.500 41.500 2.500 2.500" stroke={BLUE} strokeWidth="1.8" strokeLinecap="round" />
      <rect x="154" y="33" width="30" height="12" rx="6" fill={BLUE} />
      <Car x={72} y={56} s={0.92} />
      <path d="M176 60c-3-5-10-3-10 3 0 5 6 8 10 11 4-3 10-6 10-11 0-6-7-8-10-3Z" fill={RED} />
      <path d="m170 98 6 28 6-9 10-1z" fill="#fff" stroke={NAVY} strokeWidth="3" strokeLinejoin="round" />
    </>
  ),
  // 직접 점검하고 사진·상태표를 보내는 모습
  inspect: (
    <>
      <path d="M-90 132h420v28H-90z" fill={MID} />
      <Car x={18} y={82} s={1.24} />
      <circle cx="58" cy="70" r="26" fill="#fff" opacity=".55" /><circle cx="58" cy="70" r="26" fill="none" stroke={NAVY} strokeWidth="6" />
      <path d="M39 89 22 108" stroke={NAVY} strokeWidth="9" strokeLinecap="round" />
      <Paper x={160} y={22} w={62} h={86}>
        <rect x="20" y="-6" width="22" height="12" rx="4" fill={NAVY} />
        {[20, 40, 60].map((y) => <g key={y}><Check x={14} y={y + 2} r={6} /><rect x="26" y={y} width="26" height="4" rx="2" fill={MID} /></g>)}
      </Paper>
      <g transform="translate(104 24)"><rect width="42" height="30" rx="6" fill={BLUE} /><rect x="13" y="-6" width="16" height="8" rx="3" fill={BLUE} /><circle cx="21" cy="15" r="9" fill="#fff" /><circle cx="21" cy="15" r="4.500" fill={NAVY} /></g>
    </>
  ),
  // 한 번에 회사 계좌로 송금
  pay: (
    <>
      <Paper x={26} y={46} w={66} h={86}>
        <rect x="10" y="12" width="28" height="6" rx="3" fill={BLUE} /><Rows x={10} y={28} w={46} n={3} />
        <rect x="10" y="62" width="46" height="14" rx="4" fill={RED} /><path d="M20 69h26" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      </Paper>
      <path d="M98 82h34" stroke={BLUE} strokeWidth="6" strokeLinecap="round" strokeDasharray="1 11" /><path d="m130 72 12 10-12 10z" fill={BLUE} />
      <path d="M150 66 186 42l36 24v8h-72z" fill={NAVY} />
      <path d="M156 80h10v32h-10zM173 80h10v32h-10zM190 80h10v32h-10zM206 80h10v32h-10z" fill={BLUE} />
      <path d="M150 114h72v10h-72z" fill={NAVY} />
      <circle cx="186" cy="60" r="6" fill="#fff" />
      <Check x={214} y={38} r={15} fill={RED} />
    </>
  ),
  // 차를 싣고 오는 모습
  collect: (
    <>
      <Cloud x={66} y={24} /><Cloud x={150} y={14} />
      <path d="M0 130h240v30H0z" fill={MID} /><path d="M10 145h30M66 145h30M122 145h30M178 145h30" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <path d="M14 108h150v10H14z" fill={NAVY} />
      <Car x={30} y={63} s={1.05} />
      <path d="M168 118V72c0-4 3-7 7-7h24c4 0 7 2 9 5l13 20c2 3 3 5 3 8v20z" fill={BLUE} />
      <path d="M182 74h15c2 0 4 1 5 3l8 14h-28z" fill="#fff" />
      {[42, 62, 186, 208].map((cx) => <g key={cx}><circle cx={cx} cy="122" r="11" fill={NAVY} stroke={SKY} strokeWidth="2" /><circle cx={cx} cy="122" r="4" fill="#fff" /></g>)}
    </>
  ),
  // 수출 서류와 도장
  documents: (
    <>
      <g transform="rotate(-8 90 80)"><Paper x={48} y={32} w={74} h={94}><Rows x={12} y={16} w={50} n={6} gap={11} /></Paper></g>
      <Paper x={84} y={24} w={80} h={104}>
        <rect x="12" y="13" width="34" height="7" rx="3.500" fill={BLUE} /><Rows x={12} y={30} w={56} n={3} />
        <circle cx="54" cy="78" r="17" fill="none" stroke={RED} strokeWidth="4" /><path d="m46 78 6 6 11-12" fill="none" stroke={RED} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </Paper>
      <g transform="rotate(18 194 70)"><circle cx="194" cy="40" r="13" fill={NAVY} /><path d="M189 48h10l4 26h-18z" fill={NAVY} /><rect x="174" y="74" width="40" height="14" rx="4" fill={RED} /></g>
    </>
  ),
  // 배에 실어 보내는 모습
  ship: (
    <>
      <Cloud x={96} y={10} /><Cloud x={200} y={24} />
      <path d="M20 46c0-4 3-7 7-7h166c5 0 9 2 12 6l17 27v28l-12 34H32c-7 0-12-5-12-12z" fill="#fff" stroke={MID} strokeWidth="2" />
      <path d="M20 100h202l-12 40H32c-7 0-12-5-12-12z" fill={NAVY} />
      <path d="M150 26h34v13h-34z" fill="#fff" stroke={MID} strokeWidth="2" /><path d="M62 25h16v14H62z" fill={RED} />
      <path d="M156 30h6v5h-6zM166 30h6v5h-6zM176 30h4v5h-4z" fill={BLUE} />
      <rect x="40" y="52" width="132" height="54" rx="8" fill={MID} />
      <path d="M46 100h120" stroke={NAVY} strokeWidth="3" strokeLinecap="round" />
      <Car x={58} y={56} s={0.92} />
      <path d="M184 60h22l9 14h-31z" fill={BLUE} />
      <Sea y={128} />
    </>
  ),
  // 담당자와 이야기하는 모습 (경매 안내)
  talk: (
    <>
      <path d="M42 22h104a14 14 0 0 1 14 14v46a14 14 0 0 1-14 14H76l-22 20V96H42a14 14 0 0 1-14-14V36a14 14 0 0 1 14-14Z" fill="#fff" stroke={MID} strokeWidth="2" />
      <Car x={46} y={38} s={0.9} />
      <path d="M130 84h72a14 14 0 0 1 14 14v22a14 14 0 0 1-14 14h-4v16l-18-16h-50a14 14 0 0 1-14-14V98a14 14 0 0 1 14-14Z" fill={BLUE} />
      <path d="M134 102h64M134 116h42" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  // 경매에서 낙찰받는 모습
  bid: (
    <>
      <path d="M-90 132h420v28H-90z" fill={MID} />
      <Car x={14} y={80} s={1.14} />
      <path d="M150 122h74v12h-74z" fill={NAVY} />
      <g transform="translate(186 66) rotate(-38)">
        <rect x="-26" y="-15" width="52" height="30" rx="4" fill={RED} /><path d="M-36-19h11v38h-11zM25-19h11v38H25z" fill={NAVY} /><path d="M-5 15H5v62H-5z" fill={BLUE} />
      </g>
      <Check x={56} y={48} r={16} />
    </>
  ),
  // 도착항에서 차를 받는 모습
  arrive: (
    <>
      <Cloud x={170} y={16} />
      <path d="M0 104h62v56H0z" fill={BLUE} /><path d="M0 116c10-5 20-5 30 0s20 5 30 0" fill="none" stroke="#fff" strokeWidth="2" opacity=".5" />
      <path d="M0 74h46l-8 30H0z" fill={NAVY} /><path d="M0 50h26v24H0z" fill="#fff" stroke={MID} strokeWidth="2" />
      <path d="M58 122h182v38H58z" fill={MID} /><path d="M58 122h182v5H58z" fill={NAVY} />
      <Car x={82} y={74} s={1.08} />
      <path d="M136 14c-14 0-25 11-25 24 0 17 25 36 25 36s25-19 25-36c0-13-11-24-25-24Z" fill={RED} /><circle cx="136" cy="38" r="10" fill="#fff" />
      <g transform="translate(208 82)"><circle cy="-14" r="9" fill={NAVY} /><path d="M-12 40V8a12 12 0 0 1 24 0v32z" fill={BLUE} /><path d="M-10 8-26-6" stroke={BLUE} strokeWidth="7" strokeLinecap="round" /></g>
    </>
  ),
} as const;

export type StepArtName = keyof typeof ART;

export function StepArt({ name }: { name: StepArtName }) {
  return (
    <svg viewBox="0 0 240 160" className="step-art" aria-hidden="true" focusable="false">
      <rect width="240" height="160" fill={SKY} />
      {ART[name]}
    </svg>
  );
}

/** 옆에서 본 SUV. 크기는 Car와 같다 */
export function Suv({ x, y, s = 1, fill, edge }: { x: number; y: number; s?: number; fill: string; edge?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M6 38c-4 0-6-2-6-6V13C0 5 4 0 12 0h46c5 0 9 2 12 5l10 10 14 3c6 1 10 5 10 11v4c0 3-2 5-5 5z" fill={fill} stroke={edge} strokeWidth="1.6" />
      <path d="M8 15v-5c0-3 2-5 5-5h12v10zM30 5h20v10H30zM55 5h3c3 0 6 1 8 3l7 7H55z" fill={edge ? MID : "#fff"} />
      <path d="M99 23c3 1 5 3 5 6h-7v-6z" fill="#ffd9a0" /><path d="M0 21h5v6H0z" fill={RED} />
      {[23, 81].map((cx) => <g key={cx}><circle cx={cx} cy="36" r="10.500" fill={NAVY} /><circle cx={cx} cy="36" r="4.500" fill="#fff" /></g>)}
    </g>
  );
}

/** 믿을 수 있는 이유 6가지 그림 */
const TRUST = {
  car: <><path d="M0 74h96v22H0z" fill={MID} /><Car x={7} y={41} s={0.79} /><path d="m48 9 4.700 9.500 10.500 1.500-7.600 7.400 1.800 10.400L48 32.900l-9.400 4.900 1.800-10.400-7.600-7.400 10.500-1.500z" fill="#ffd166" /></>,
  since: <><path d="m30 54-8 34 14-7 8 12 6-32zM66 54l8 34-14-7-8 12-6-32z" fill={RED} /><circle cx="48" cy="38" r="31" fill={BLUE} /><circle cx="48" cy="38" r="24" fill="#fff" /><text x="48" y="44" textAnchor="middle" fontSize="17" fontWeight="800" fill={NAVY}>2010</text></>,
  photo: <><path d="M14 30h16l6-10h24l6 10h16a6 6 0 0 1 6 6v36a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6V36a6 6 0 0 1 6-6Z" fill={BLUE} /><circle cx="48" cy="53" r="20" fill="#fff" /><circle cx="48" cy="53" r="15" fill={SKY} /><Car x={34.500} y={45} s={0.26} /><circle cx="78" cy="40" r="3.500" fill="#ffd166" /></>,
  once: <><Paper x={20} y={10} w={52} h={68}><rect x="9" y="11" width="26" height="6" rx="3" fill={BLUE} /><Rows x={9} y={25} w={34} n={2} /><rect x="9" y="47" width="34" height="12" rx="4" fill={RED} /></Paper><Check x={70} y={72} r={17} fill={BLUE} /></>,
  bank: <><path d="M48 12 84 32v8H12v-8z" fill={NAVY} /><circle cx="48" cy="29" r="5" fill="#fff" />{[20, 36, 52, 68].map((x) => <rect key={x} x={x} y="44" width="8" height="26" fill={BLUE} />)}<path d="M12 73h72v9H12z" fill={NAVY} /><path d="M70 46 87 52v13c0 11-7 18-17 22-10-4-17-11-17-22V52z" fill={RED} stroke="#fff" strokeWidth="3" /><path d="m62 66 6 6 11-12" fill="none" stroke="#fff" strokeWidth="4.500" strokeLinecap="round" strokeLinejoin="round" /></>,
  ship: <><rect x="20" y="30" width="16" height="13" fill={RED} /><rect x="38" y="30" width="16" height="13" fill="#ffd166" /><rect x="29" y="16" width="16" height="13" fill={BLUE} /><path d="M60 22h16v21H60z" fill="#fff" stroke={MID} strokeWidth="2" /><path d="M64 28h8v5h-8z" fill={NAVY} /><path d="M8 44h80l-9 28H18z" fill={NAVY} /><path d="M0 70c8-6 16-6 24 0s16 6 24 0 16-6 24 0 16 6 24 0v26H0z" fill={BLUE} /><path d="M0 82c8-6 16-6 24 0s16 6 24 0 16-6 24 0 16 6 24 0" fill="none" stroke="#fff" strokeWidth="2" opacity=".5" /></>,
} as const;

export function TrustArt({ name }: { name: keyof typeof TRUST }) {
  return (
    <svg viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false">
      <rect width="96" height="96" fill={SKY} />
      {TRUST[name]}
    </svg>
  );
}

/** 우리 매물이 있는 매장. 넓은 칸에서는 위쪽이, 좁은 칸에서는 양옆이 잘리므로 차는 아래 가운데에 모은다. */
export function StockArt() {
  return (
    <svg viewBox="0 0 360 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <rect width="360" height="240" fill="#d5e0ff" />
      <circle cx="298" cy="42" r="19" fill="#ffd166" />
      <Cloud x={44} y={26} /><Cloud x={262} y={50} /><Cloud x={150} y={14} />
      <path d="M58 76h244v124H58z" fill={MID} /><path d="M50 62h260v22a4 4 0 0 1-4 4H54a4 4 0 0 1-4-4z" fill={BLUE} />
      {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${50 + i * 26} 88h26v11a13 13 0 0 1-26 0z`} fill={i % 2 ? "#fff" : RED} />)}
      {[72, 146, 220].map((x) => <g key={x}><rect x={x} y="120" width="68" height="80" rx="4" fill="#f1f5ff" /><path d={`m${x + 12} 164 34-44h12l-46 60z`} fill="#fff" /></g>)}
      <path d="M0 186h360v54H0z" fill={MID} /><path d="M0 186h360v5H0z" fill="#fff" />
      <path d="m30 240 18-44M118 240l8-44M242 240l-8-44M330 240l-18-44" stroke="#fff" strokeWidth="4" />
      <Suv x={30} y={146} s={1.12} fill={BLUE} />
      <Suv x={214} y={146} s={1.12} fill="#fff" edge={BLUE} />
      <Car x={96} y={156} s={1.6} />
      <g transform="translate(180 128)"><circle r="18" fill={RED} stroke="#fff" strokeWidth="3" /><path d="M0-4c-3-5-10-3-10 3 0 5 6 8 10 11 4-3 10-6 10-11 0-6-7-8-10-3Z" fill="#fff" /></g>
      <Check x={64} y={128} r={12} /><Check x={296} y={128} r={12} />
    </svg>
  );
}

/** 한국 중고차 사이트에서 링크를 복사해 보내는 3단계 그림 */
export function LinkArt({ name }: { name: "open" | "send" }) {
  return (
    <svg viewBox="0 0 64 64" width="40" height="40" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="16" fill={SKY} />
      {name === "open" && <><rect x="12" y="15" width="40" height="34" rx="5" fill="#fff" stroke={NAVY} strokeWidth="3" /><path d="M12 24h40" stroke={NAVY} strokeWidth="3" /><Car x={17} y={29} s={0.29} /></>}
      {name === "send" && <path d="M12 31 52 14 41 50 30 38zM30 38l22-24-28 20" fill={RED} stroke="#fff" strokeWidth="2" strokeLinejoin="round" />}
      <rect x="1" y="1" width="62" height="62" rx="15" fill="none" stroke={LINE} strokeWidth="1" />
    </svg>
  );
}

/** 배(선적), 경매 망치, 중고차 사이트 그림 */
const SOURCE = {
  ship: <><path d="M10 40h44l-6 12H17z" fill={BLUE} /><path d="M17 22h26v18H17z" fill="#fff" stroke={NAVY} strokeWidth="2.5" /><path d="M43 28h7v12h-7z" fill={RED} /><path d="M22 28h5v5h-5zM31 28h5v5h-5z" fill={BLUE} /></>,
  auction: <><path d="M12 47h28v7H12z" fill={NAVY} /><g transform="rotate(-42 36 26)"><rect x="25" y="17" width="22" height="18" rx="3" fill={RED} /><path d="M21 15h6v22h-6zM45 15h6v22h-6z" fill={NAVY} /><path d="M33 35h6v24h-6z" fill={BLUE} /></g></>,
  web: <><rect x="9" y="13" width="46" height="38" rx="5" fill="#fff" stroke={NAVY} strokeWidth="2.5" /><path d="M9 23h46" stroke={NAVY} strokeWidth="2.5" /><path d="M15 18h.1M21 18h.1" stroke={RED} strokeWidth="4" strokeLinecap="round" /><Car x={14} y={29} s={0.36} /></>,
};
export function SourceArt({ name }: { name: keyof typeof SOURCE }) {
  return (
    <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="16" fill={SKY} />
      {SOURCE[name]}
    </svg>
  );
}
