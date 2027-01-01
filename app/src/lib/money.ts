/** Adds decimal strings in whole paise so no cents are lost ("249.50" + "100" = "349.50"). */
export function sumAmounts(amounts: string[]): string {
  const paise = amounts.reduce((total, amount) => {
    const [whole, fraction = ''] = amount.split('.');
    return total + Number(whole) * 100 + Number(fraction.padEnd(2, '0').slice(0, 2));
  }, 0);
  return (paise / 100).toFixed(2);
}

export function formatMoney(amount: string, currency = 'INR'): string {
  const value = Number(amount);
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export const expenseCategories = ['Food', 'Groceries', 'Travel', 'Bills', 'Shopping', 'Health', 'Fun', 'Other'];
