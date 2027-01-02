import { Item, Sale, Expense, ExpenseCategory, Invoice, Purchase, Voucher } from '@/types';

export const todayISO = (): string => new Date().toISOString().slice(0, 10);

const uid = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const SEED_ITEMS: Item[] = [
  { item_code: 'ITM-001', item_name: 'مياه كبيرة', category: 'مشروبات باردة', unit_cost: 0.5, sale_price: 1.0 },
  { item_code: 'ITM-002', item_name: 'شاي أحمر', category: 'مشروبات ساخنة', unit_cost: 0.3, sale_price: 1.0 },
  { item_code: 'ITM-003', item_name: 'إسبرسو', category: 'قهوة', unit_cost: 1.2, sale_price: 3.5 },
  { item_code: 'ITM-004', item_name: 'شيك فانيلا', category: 'مشروبات باردة', unit_cost: 2.5, sale_price: 6.0 },
  { item_code: 'ITM-005', item_name: 'كابتشينو', category: 'قهوة', unit_cost: 1.5, sale_price: 4.5 },
  { item_code: 'ITM-006', item_name: 'لاتيه', category: 'قهوة', unit_cost: 1.6, sale_price: 5.0 },
  { item_code: 'ITM-007', item_name: 'عصير برتقال طازج', category: 'مشروبات باردة', unit_cost: 1.8, sale_price: 4.0 },
  { item_code: 'ITM-008', item_name: 'كرواسان جبن', category: 'معجنات', unit_cost: 1.0, sale_price: 2.5 },
];

const seedSales = (): Sale[] => {
  const d = todayISO();
  return [
    { sale_id: uid(), sale_date: d, item_code: 'ITM-003', qty: 4, unit_cost: 1.2, sale_price: 3.5 },
    { sale_id: uid(), sale_date: d, item_code: 'ITM-002', qty: 6, unit_cost: 0.3, sale_price: 1.0 },
    { sale_id: uid(), sale_date: d, item_code: 'ITM-004', qty: 2, unit_cost: 2.5, sale_price: 6.0 },
    {
      sale_id: uid(), sale_date: d, item_code: 'ITM-001', qty: 10, unit_cost: 0.5, sale_price: 1.0,
    },
  ];
};

const seedExpenses = (): Expense[] => {
  const d = todayISO();
  return [
    { expense_id: uid(), expense_date: d, expense_title: 'فواتير كهرباء', category: 'تشغيلية', amount: 15 },
    { expense_id: uid(), expense_date: d, expense_title: 'أكياس وأكواب ورقية', category: 'أخرى', amount: 8 },
    { expense_id: uid(), expense_date: d, expense_title: 'إصلاح ماكينة القهوة', category: 'صيانة', amount: 25 },
  ];
};

const KEYS = {
  items: 'pos_items',
  sales: 'pos_sales',
  expenses: 'pos_expenses',
  invoices: 'pos_invoices',
  purchases: 'pos_purchases',
  vouchers: 'pos_vouchers',
} as const;

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function save<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // تجاهل: قد تكون الذاكرة ممتلئة أو محجوزة
  }
}

export const storage = {
  loadItems: (): Item[] => load<Item[]>(KEYS.items, SEED_ITEMS),
  saveItems: (items: Item[]) => save(KEYS.items, items),
  loadSales: (): Sale[] => load<Sale[]>(KEYS.sales, seedSales()),
  saveSales: (sales: Sale[]) => save(KEYS.sales, sales),
  loadExpenses: (): Expense[] => load<Expense[]>(KEYS.expenses, seedExpenses()),
  saveExpenses: (e: Expense[]) => save(KEYS.expenses, e),
  loadInvoices: (): Invoice[] => load<Invoice[]>(KEYS.invoices, []),
  saveInvoices: (inv: Invoice[]) => save(KEYS.invoices, inv),
  loadPurchases: (): Purchase[] => load<Purchase[]>(KEYS.purchases, []),
  savePurchases: (p: Purchase[]) => save(KEYS.purchases, p),
  loadVouchers: (): Voucher[] => load<Voucher[]>(KEYS.vouchers, []),
  saveVouchers: (v: Voucher[]) => save(KEYS.vouchers, v),
  newId: uid,
};

export const EXPENSE_CATEGORIES: ExpenseCategory[] = ['تشغيلية', 'صيانة', 'ضيافة', 'أخرى'];

export const CURRENCY = 'SY';

export const fmt = (n: number): string =>
  `${n.toLocaleString('ar', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${CURRENCY}`;

export const formatDateAr = (iso: string): string => {
  try {
    return new Date(`${iso}T00:00:00`).toLocaleDateString('ar', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
};
