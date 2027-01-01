/** Money is kept as decimal strings ("249.50") and added up in whole paise, never as floats. */

export function toPaise(amount: string | null | undefined): number {
  if (!amount) return 0;
  const negative = amount.startsWith('-');
  const [whole, fraction = ''] = amount.replace('-', '').split('.');
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, '0').slice(0, 2));
  return negative ? -paise : paise;
}

export function fromPaise(paise: number): string {
  return (Math.round(paise) / 100).toFixed(2);
}

/** Adds decimal strings in whole paise so no cents are lost ("249.50" + "100" = "349.50"). */
export function sumAmounts(amounts: string[]): string {
  return fromPaise(amounts.reduce((total, amount) => total + toPaise(amount), 0));
}

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const inrPaise = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });

/** ₹12,500 (paise shown only when there are any). */
export function formatMoney(amount: string | number, currency = 'INR'): string {
  // `|| 0` turns -0 into 0 so nothing shows as "-₹0".
  const value = (typeof amount === 'number' ? amount : Number(amount)) || 0;
  try {
    if (currency === 'INR') return (Number.isInteger(value) ? inr : inrPaise).format(value);
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

/** Short form for tight spaces: ₹8.4 L, ₹1.2 Cr, otherwise the full amount. */
export function formatMoneyShort(amount: string | number): string {
  const value = typeof amount === 'number' ? amount : Number(amount);
  const abs = Math.abs(value);
  if (abs >= 1_00_00_000) return `₹${(value / 1_00_00_000).toFixed(1).replace(/\.0$/, '')} Cr`;
  if (abs >= 1_00_000) return `₹${(value / 1_00_000).toFixed(1).replace(/\.0$/, '')} L`;
  return formatMoney(Math.round(value));
}

/** Cleans what the user typed into an amount string, or null when it is not a valid amount. */
export function parseAmountInput(text: string): string | null {
  const clean = text.replace(/,/g, '').trim();
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(clean) || Number(clean) <= 0) return null;
  return Number(clean).toFixed(2);
}

export const expenseCategories = ['Food', 'Groceries', 'Transport', 'Bills', 'Shopping', 'Health', 'Family', 'Rent', 'Fun', 'Other'];
export const incomeCategories = ['Salary', 'Business', 'Interest', 'Gift', 'Refund', 'Other'];

/** Category of the expense recorded for a paid EMI (the API uses the same name). */
export const emiCategory = 'EMI';

/** Ionicons names per category. */
export const categoryIcons: Record<string, string> = {
  Food: 'restaurant-outline',
  Groceries: 'basket-outline',
  Transport: 'bus-outline',
  Travel: 'airplane-outline',
  Bills: 'receipt-outline',
  Shopping: 'bag-handle-outline',
  Health: 'heart-outline',
  Family: 'people-outline',
  Rent: 'home-outline',
  Fun: 'happy-outline',
  EMI: 'business-outline',
  Salary: 'briefcase-outline',
  Business: 'storefront-outline',
  Interest: 'trending-up-outline',
  Gift: 'gift-outline',
  Refund: 'return-down-back-outline',
  Other: 'ellipsis-horizontal-outline',
};

const methodLabels: Record<string, string> = { UPI: 'UPI', CASH: 'Cash', CARD: 'Card', BANK: 'Bank', OTHER: 'Other' };
export const paymentMethodLabel = (method: string) => methodLabels[method] ?? method;
