export type Category = string;

export interface Item {
  item_code: string;
  item_name: string;
  category: Category;
  unit_cost: number;
  sale_price: number;
  last_purchase_price?: number;
  unit?: string;
}

export interface Sale {
  sale_id: string;
  sale_date: string; // YYYY-MM-DD
  item_code: string;
  qty: number;
  unit_cost: number; // يُسحب تلقائياً في الخلفية
  sale_price: number;
}

export type ExpenseCategory = 'تشغيلية' | 'صيانة' | 'ضيافة' | 'أخرى';

export interface Expense {
  expense_id: string;
  expense_date: string; // YYYY-MM-DD
  expense_title: string;
  category: ExpenseCategory;
  amount: number;
}

export type AccountKind = 'تجميعي' | 'فرعي';
export type AccountNature = 'مدين' | 'دائن';

export interface Account {
  code: string;
  name: string;
  parent_code: string | null;
  account_kind: AccountKind;
  nature: AccountNature;
}

export type Tab = 'home' | 'pos' | 'ops' | 'reports' | 'items' | 'accounts' | 'warehouses' | 'customers' | 'suppliers' | VoucherType;

export type PayType = 'نقدي' | 'آجل';

export interface InvoiceLine {
  item_code: string;
  qty: number;
  unit_cost: number;
  sale_price: number;
}

export interface Invoice {
  invoice_no: string;
  invoice_date: string; // YYYY-MM-DD
  pay_type: PayType;
  customer_name: string | null;
  lines: InvoiceLine[];
  total: number;
  cost: number;
  profit: number;
}

export interface JournalLine { account_code: string; debit: number; credit: number; }

export interface Purchase {
  invoice_no: string;
  invoice_date: string;
  invoice_time: string;
  pay_type: PayType;
  supplier_code: string;
  supplier_name: string;
  warehouse: string;
  note: string;
  lines: { item_code: string; qty: number; price: number }[];
  total: number;
  journal: JournalLine[];
}

export type VoucherType = 'transfer' | 'damage' | 'purchase_return' | 'sales_return';

export interface Voucher {
  no: string; type: VoucherType; date: string; time: string; currency: 'SY';
  warehouse_code: string; to_code?: string; pay_type?: PayType; party_code?: string;
  reason?: string; ref: string; note: string;
  lines: { item_code: string; qty: number; price: number; cost: number }[];
  total: number; journal: JournalLine[];
}
