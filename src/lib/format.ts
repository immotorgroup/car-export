const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const num = new Intl.NumberFormat("en-US");

export const formatUsd = (n: number) => usd.format(n);
export const formatKm = (n: number) => `${num.format(n)} km`;
export const formatNumber = (n: number) => num.format(n);
export const formatEngine = (cc: number) => (cc > 0 ? `${num.format(cc)} cc` : "Electric motor");
