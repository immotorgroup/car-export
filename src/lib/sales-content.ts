// 판매 페이지에 쓰는 문구·사실. 회사 소개서(IM_Introduction) 기준의 실제 내용만 넣는다.
// 결제 조건만 소개서(70% + 30%)와 다르다: 대표 결정으로 BE FORWARD처럼 100% 한 번에, 48시간 안에 받는다.

export const BUY_STEPS = [
  { title: "Choose & inquire", body: "Pick a car (or tell us the model and budget) and your destination port." },
  { title: "Get your quote", body: "We email the best price, shipping cost and delivery terms – usually within 24 hours." },
  { title: "Check the car", body: "Ask for close-up photos or a video of any part. You decide before you pay." },
  { title: "Pay in full", body: "Confirm the order and pay 100% of the proforma invoice by T/T to our company account within 48 hours." },
  { title: "We ship", body: "We ship by Ro-Ro or container and send you the shipping schedule. Original documents follow by DHL/EMS." },
];

export const TRUST_POINTS = [
  { art: "car", title: "Korean car specialists", body: "Cars are our business. We buy, inspect and ship Korean cars to buyers around the world." },
  { art: "since", title: "Since 2010", body: "More than 15 years of exporting Korean cars from Seoul." },
  { art: "photo", title: "See it before you pay", body: "Photos of the actual car, plus close-ups or a video of any part on request – you make the final call." },
  { art: "once", title: "One clear payment", body: "You pay the total on your proforma invoice once. No balance to settle later." },
  { art: "bank", title: "Company account only", body: "We never ask you to pay a personal account. Bank details are on your proforma invoice." },
  { art: "ship", title: "Trusted logistics partners", body: "Ro-Ro and container shipping with major Korean carriers such as Hyundai Glovis." },
] as const;

export const SHIPPING_METHODS = [
  { title: "Ro-Ro", img: "/shipments/by-roro.jpg", body: "Cars are driven onto the vessel – the most cost-effective option for ports with Ro-Ro service." },
  { title: "Container", img: "/shipments/by-container.jpg", body: "Regular sailings to ports worldwide. Share a container and add parts to the same shipment." },
];

/** 바이어가 직접 차를 찾아볼 수 있는 한국 중고차 사이트(첫 화면 주소). 수출 경쟁 업체는 넣지 않는다. */
export const KOREAN_CAR_SITES = [
  { name: "Encar", local: "엔카", url: "https://www.encar.com" },
  { name: "KB Chachacha", local: "KB차차차", url: "https://www.kbchachacha.com" },
  { name: "K Car", local: "케이카", url: "https://www.kcar.com" },
  { name: "Bobaedream", local: "보배드림", url: "https://www.bobaedream.co.kr" },
];

/** 차를 사 오는 경매장 (경매 페이지·파트너 카드 공용) */
export const AUCTIONS = [
  { name: "Hyundai Glovis Autobell", note: "Dealer auction by Hyundai Glovis" },
  { name: "Lotte Auto Auction", note: "Large weekly dealer auction" },
  { name: "K Car Auction", note: "Dealer auction run by K Car" },
  { name: "Autohub Auction", note: "Dealer auction" },
  { name: "HeyDealer", note: "Online dealer bidding platform" },
];

/** 파트너 칸에 나오는 회사. 엔카는 제휴사가 아니라 차를 찾는 사이트이므로 설명을 그렇게 적는다. */
export const PARTNERS = [
  { art: "ship", name: "Hyundai Glovis", note: "Ro-Ro shipping" },
  ...AUCTIONS.map((a) => ({ art: "auction" as const, ...a })),
  { art: "web", name: "Encar", note: "Used car website where we find cars" },
] as const;

/** 고객 사진. 첫 화면에는 앞의 8장만 나온다. 번호판은 가리고 올린다. */
export const BUYERS = [
  { country: "Ghana", img: "/buyers/ghana.jpg" },
  { country: "Guatemala", img: "/buyers/guatemala.jpg" },
  { country: "Libya", img: "/buyers/libya.jpg" },
  { country: "Mongolia", img: "/buyers/mongolia.jpg" },
  { country: "Ethiopia", img: "/buyers/ethiopia-car.jpg" },
  { country: "Egypt", img: "/buyers/egypt.jpg" },
  { country: "Cameroon", img: "/buyers/cameroon-car.jpg" },
  { country: "Morocco", img: "/buyers/morocco.jpg" },
  { country: "Guatemala", img: "/buyers/guatemala-terracan.jpg" },
  { country: "Yemen", img: "/buyers/yemen.jpg" },
  { country: "Sudan", img: "/buyers/sudan.jpg" },
  { country: "Ghana", img: "/buyers/ghana-ambulance.jpg" },
];

/** 차를 보낸 나라. 회사 소개서와 회사 사진첩(wixsite.com/immotor)에 주문·선적 기록이 있는 곳만 넣는다. */
export const COUNTRIES_SERVED = [
  "Ghana", "Guatemala", "Libya", "Ethiopia", "Egypt", "Yemen", "Sudan",
  "Cameroon", "Morocco", "Djibouti", "Cambodia", "Mongolia", "Philippines", "Canada",
];

/** 실제 선적 사진. 나라는 회사 사진첩에 적힌 그대로이고, 설명은 사진에 보이는 것만 쓴다. */
export const SHIPMENTS = [
  { place: "Libya", note: "Loading onto the vessel", img: "/shipments/libya.jpg" },
  { place: "Guatemala", note: "On the transporter truck", img: "/shipments/guatemala.jpg" },
  { place: "Ghana", note: "Waiting at the port", img: "/shipments/ghana.jpg" },
  { place: "Mongolia", note: "Secured in the container", img: "/shipments/mongolia.jpg" },
  { place: "Egypt", note: "Waiting at the port", img: "/shipments/egypt.jpg" },
  { place: "Cambodia", note: "On the transporter truck", img: "/shipments/cambodia.jpg" },
  { place: "Sudan", note: "Waiting at the port", img: "/shipments/sudan.jpg" },
  { place: "Djibouti", note: "Waiting at the port", img: "/shipments/djibouti.jpg" },
];

/** 현지 방문 사진 */
export const VISITS = [
  { place: "Ghana", note: "At Tema port", img: "/visits/ghana.jpg" },
  { place: "Morocco", note: "A meal together", img: "/visits/morocco.jpg" },
  { place: "Ethiopia", note: "At a used car dealer", img: "/visits/ethiopia.jpg" },
  { place: "Cambodia", note: "Visiting a client", img: "/visits/cambodia.jpg" },
];

export const FAQ = [
  { q: "How do I pay?", a: "After you confirm the order we send a proforma invoice. Pay the full amount in one payment by T/T (bank transfer) to our company account within 48 hours, and email us the T/T copy. We do not accept installments. If we do not receive the T/T copy within 48 hours, the car is released for other buyers." },
  { q: "Can I see the car before I pay?", a: "Yes. Ask us for close-up photos or a video of any part before you pay. We arrange shipment after your full payment is confirmed." },
  { q: "Is the price on the website the total price?", a: "The car price is FOB Korea. Choose your destination port to see an estimated total including ocean freight and insurance. Your final price is confirmed in our written quote." },
  { q: "Does the price include import duty?", a: "No. Import duty, taxes, port charges and delivery inside your country are not included. Ask your customs agent for the amount before you pay." },
  { q: "How long does it take?", a: "It depends on your port and the next available ship. Ask us for the next sailing date and the expected arrival before you pay. After the car is shipped we send you the shipping schedule." },
  { q: "How is the car shipped?", a: "By Ro-Ro vessel or in a container. We book the space and send you the shipping documents." },
  { q: "Which documents will I receive?", a: "Commercial invoice, packing list and the original bill of lading (B/L), sent by DHL or EMS after the car is shipped. Other documents can be arranged for your country." },
  { q: "Can you find a car that is not listed?", a: "Yes. Tell us the model, year and budget – we source from Korea's dealers and auctions every day." },
];
