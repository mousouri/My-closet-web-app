// Store settings shared by the server, the storefront and the admin dashboard.
// Safe to import from client components (no server-only code here).

export type PromoCode = { code: string; percent: number; active: boolean };

export type StoreSettings = {
  storeName: string;
  tagline: string;
  contactEmail: string;
  phone: string;
  whatsapp: string;
  instagram: string;
  address: string;
  hours: string;
  replyTime: string;
  freeShippingThreshold: number; // 0 = always free
  flatShippingRate: number;
  taxRate: number; // percent, e.g. 8
  lowStockThreshold: number;
  announcementEnabled: boolean;
  announcement: string;
  promoCodes: PromoCode[];
  // Payment methods offered at checkout (paid manually; confirmed in Admin → Orders)
  mobileMoneyEnabled: boolean;
  mobileMoneyNumber: string;
  mobileMoneyName: string;
  bankEnabled: boolean;
  bankDetails: string;
  codEnabled: boolean;
};

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "Your Closet",
  tagline: "Effortlessly elegant",
  contactEmail: "hello@yourcloset.com",
  phone: "+33 1 42 00 00 00",
  whatsapp: "",
  instagram: "yourcloset",
  address: "14 Rue de Sèvres, 75007 Paris",
  hours: "Mon–Fri 10am – 7pm\nSaturday 11am – 6pm\nSunday Closed",
  replyTime: "within 24 hours",
  freeShippingThreshold: 150,
  flatShippingRate: 8,
  taxRate: 8,
  lowStockThreshold: 5,
  announcementEnabled: false,
  announcement: "Complimentary shipping on orders over TSh 150",
  promoCodes: [
    { code: "WELCOME10", percent: 10, active: true },
    { code: "ELEGANT15", percent: 15, active: true },
  ],
  mobileMoneyEnabled: true,
  mobileMoneyNumber: "",
  mobileMoneyName: "",
  bankEnabled: false,
  bankDetails: "",
  codEnabled: true,
};

export const PAYMENT_METHODS = {
  mobile_money: { label: "Mobile money", short: "M-Pesa · Tigo Pesa · Airtel Money" },
  bank: { label: "Bank transfer", short: "Pay from your bank account" },
  cod: { label: "Cash on delivery", short: "Pay when your order arrives" },
} as const;
export type PaymentMethod = keyof typeof PAYMENT_METHODS;

export function enabledPaymentMethods(s: Pick<StoreSettings, "mobileMoneyEnabled" | "bankEnabled" | "codEnabled">): PaymentMethod[] {
  return [
    s.mobileMoneyEnabled && ("mobile_money" as const),
    s.bankEnabled && ("bank" as const),
    s.codEnabled && ("cod" as const),
  ].filter(Boolean) as PaymentMethod[];
}

/** Settings the storefront may see (promo codes stay private). */
export type PublicSettings = Omit<StoreSettings, "promoCodes" | "lowStockThreshold">;

export function toPublicSettings(s: StoreSettings): PublicSettings {
  const { promoCodes, lowStockThreshold, ...rest } = s;
  return rest;
}

/** One pricing formula for cart, checkout and the server. */
export function computeTotals(
  subtotal: number,
  discountPercent: number,
  s: Pick<StoreSettings, "freeShippingThreshold" | "flatShippingRate" | "taxRate">
) {
  const discount = subtotal * (Math.max(0, Math.min(100, discountPercent)) / 100);
  const afterDiscount = subtotal - discount;
  const shipping =
    afterDiscount === 0 || s.freeShippingThreshold <= 0 || afterDiscount >= s.freeShippingThreshold ? 0 : s.flatShippingRate;
  const tax = afterDiscount * (s.taxRate / 100);
  const round = (n: number) => Math.round(n * 100) / 100;
  return {
    subtotal: round(subtotal),
    discount: round(discount),
    shipping: round(shipping),
    tax: round(tax),
    total: round(afterDiscount + shipping + tax),
  };
}

/** "Free shipping over TSh 150" / "Free shipping on every order". */
export function freeShippingLabel(s: Pick<StoreSettings, "freeShippingThreshold">, format: (n: number) => string) {
  return s.freeShippingThreshold > 0 ? `Free shipping over ${format(s.freeShippingThreshold)}` : "Free shipping on every order";
}
