import { useMemo, useState } from 'react';
import {
  Coffee,
  ReceiptText,
  Check,
  Search,
  ShoppingCart,
  Banknote,
  CreditCard,
  Trash2,
  ChevronDown,
  ChevronLeft,
  FileText,
  X,
  PackageOpen,
} from 'lucide-react';
import { Item, Sale, Expense, ExpenseCategory, PayType, Invoice, InvoiceLine } from '@/types';
import { todayISO, EXPENSE_CATEGORIES, fmt } from '@/data';
import { storage } from '@/data';

interface Props {
  items: Item[];
  sales: Sale[];
  expenses: Expense[];
  invoices: Invoice[];
  onSaveSale: (s: Omit<Sale, 'sale_id'>) => void;
  onSaveExpense: (e: Omit<Expense, 'expense_id'>) => void;
  onCloseInvoice: (inv: Invoice, lines: InvoiceLine[]) => void;
}

export default function RecordScreen({
  items,
  sales,
  expenses,
  invoices,
  onSaveSale,
  onSaveExpense,
  onCloseInvoice,
}: Props) {
  const [tab, setTab] = useState<'pos' | 'expenses'>('pos');

  // حالة السلة
  const [cart, setCart] = useState<Record<string, number>>({});
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('الكل');
  const [payType, setPayType] = useState<PayType>('نقدي');
  const [customerName, setCustomerName] = useState('');
  const [payError, setPayError] = useState<string | null>(null);
  const [openInvoice, setOpenInvoice] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  // حالة المصاريف
  const [expDate, setExpDate] = useState(todayISO());
  const [expTitle, setExpTitle] = useState('');
  const [expCat, setExpCat] = useState<ExpenseCategory>('تشغيلية');
  const [expAmount, setExpAmount] = useState('');
  const [expDone, setExpDone] = useState(false);

  const groups = ['الكل', ...Array.from(new Set(items.map((i) => i.category)))];
  const visibleItems = items.filter((i) => {
    const matchGroup = groupFilter === 'الكل' || i.category === groupFilter;
    const q = query.trim();
    const matchText = !q || i.item_name.includes(q) || i.item_code.toLowerCase().includes(q.toLowerCase());
    return matchGroup && matchText;
  });

  const cartLines = useMemo(
    () =>
      Object.entries(cart)
        .filter(([, qty]) => qty > 0)
        .map(([code, qty]) => {
          const item = items.find((i) => i.item_code === code);
          return item ? { item, qty } : null;
        })
        .filter((x): x is { item: Item; qty: number } => x !== null),
    [cart, items]
  );

  const totalSell = cartLines.reduce((s, l) => s + l.item.sale_price * l.qty, 0);
  const totalCost = cartLines.reduce((s, l) => s + l.item.unit_cost * l.qty, 0);
  const cartCount = cartLines.reduce((s, l) => s + l.qty, 0);

  const setQty = (code: string, qty: number) =>
    setCart((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[code];
      else next[code] = qty;
      return next;
    });

  const closeInvoice = (type: PayType) => {
    if (cartLines.length === 0) return;
    if (type === 'آجل' && !customerName.trim()) {
      setPayError('اسم الزبون مطلوب عند الإغلاق الآجل');
      return;
    }
    setPayError(null);
    const seq = String(invoices.length + 1).padStart(4, '0');
    const lines: InvoiceLine[] = cartLines.map((l) => ({
      item_code: l.item.item_code,
      qty: l.qty,
      unit_cost: l.item.unit_cost,
      sale_price: l.item.sale_price,
    }));
    const inv: Invoice = {
      invoice_no: `INV-${seq}`,
      invoice_date: todayISO(),
      pay_type: type,
      customer_name: type === 'آجل' ? customerName.trim() : null,
      lines,
      total: totalSell,
      cost: totalCost,
      profit: totalSell - totalCost,
    };
    onCloseInvoice(inv, lines);
    setCart({});
    setCustomerName('');
    setPayType('نقدي');
    setCartOpen(false);
  };

  const handleSaveExpense = () => {
    const amount = parseFloat(expAmount);
    if (!expTitle.trim() || !amount || amount <= 0) return;
    onSaveExpense({
      expense_date: expDate,
      expense_title: expTitle.trim(),
      category: expCat,
      amount,
    });
    setExpDone(true);
    setExpTitle('');
    setExpAmount('');
    window.setTimeout(() => setExpDone(false), 1800);
  };

  const todayExpensesCount = expenses.filter((e) => e.expense_date === expDate).length;

  return (
    <div className="space-y-4">
      {/* التبويبات */}
      <div className="flex gap-1 bg-slate-200/70 p-1 rounded-2xl">
        <button
          type="button"
          onClick={() => setTab('pos')}
          className={`tab-btn ${tab === 'pos' ? 'bg-white text-emerald-700 shadow' : 'text-slate-500'}`}
        >
          <Coffee className="w-5 h-5" /> نقطة البيع
        </button>
        <button
          type="button"
          onClick={() => setTab('expenses')}
          className={`tab-btn ${tab === 'expenses' ? 'bg-white text-emerald-700 shadow' : 'text-slate-500'}`}
        >
          <ReceiptText className="w-5 h-5" /> مصاريف
        </button>
      </div>

      {tab === 'pos' ? (
        <>
          {/* شريط السلة — زر عائم ثابت يظهر عند وجود مواد في السلة */}
          {cartCount > 0 && (
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="fixed bottom-20 inset-x-4 z-30 max-w-md mx-auto min-h-14 rounded-2xl bg-gradient-to-l from-emerald-600 to-teal-600 text-white shadow-xl shadow-emerald-900/30 flex items-center justify-between px-4 active:scale-[0.98] transition"
            >
              <span className="flex items-center gap-2 font-extrabold">
                <span className="relative">
                  <ShoppingCart className="w-6 h-6" />
                  <span className="absolute -top-2 -left-2 bg-white text-emerald-700 text-[11px] font-extrabold rounded-full w-5 h-5 flex items-center justify-center">
                    {cartCount}
                  </span>
                </span>
                عرض السلة
              </span>
              <span className="font-extrabold">{fmt(totalSell)}</span>
            </button>
          )}

          {/* نافذة تفاصيل السلة */}
          {cartOpen && (
            <div className="fixed inset-0 z-40 flex items-end justify-center">
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setCartOpen(false)}
                className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
              />
              <div className="relative w-full max-w-md bg-white rounded-t-3xl shadow-2xl animate-[slideUp_.25s_ease-out] max-h-[85vh] flex flex-col">
                <div className="flex items-center justify-between px-5 pt-5 pb-3">
                  <h2 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
                    <ShoppingCart className="w-5 h-5 text-emerald-600" /> سلة الفاتورة
                    <span className="text-xs font-bold text-slate-400 bg-slate-100 rounded-full px-2.5 py-0.5">
                      {cartCount} وحدة
                    </span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setCartOpen(false)}
                    className="p-2 rounded-full bg-slate-100 text-slate-500"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto px-5 pb-2">
                  {cartLines.length === 0 ? (
                    <div className="py-10 text-center text-slate-400">
                      <PackageOpen className="w-10 h-10 mx-auto mb-2 opacity-50" />
                      السلة فارغة — أضف مواد من شاشة نقطة البيع
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {cartLines.map(({ item, qty }) => (
                        <li key={item.item_code} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-bold text-slate-800 text-sm truncate">{item.item_name}</p>
                              <p className="text-[11px] text-slate-400">
                                <span className="font-bold text-emerald-700">{fmt(item.sale_price)}</span> × {qty} ={' '}
                                <span className="font-bold text-slate-700">{fmt(item.sale_price * qty)}</span>
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setQty(item.item_code, 0)}
                              className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 shrink-0 transition"
                              aria-label="حذف المادة"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="flex items-center justify-center gap-3 mt-2">
                            <button
                              type="button"
                              onClick={() => setQty(item.item_code, qty - 1)}
                              className="w-9 h-9 rounded-lg bg-slate-200 text-slate-600 text-lg font-bold active:scale-90 transition"
                              aria-label="إنقاص"
                            >
                              −
                            </button>
                            <span className="w-10 text-center font-extrabold">{qty}</span>
                            <button
                              type="button"
                              onClick={() => setQty(item.item_code, qty + 1)}
                              className="w-9 h-9 rounded-lg bg-emerald-600 text-white text-lg font-bold active:scale-90 transition"
                              aria-label="زيادة"
                            >
                              +
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="border-t border-slate-200 px-5 py-3 space-y-3 bg-white rounded-b-3xl">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-700">إجمالي الفاتورة</span>
                    <span className="font-extrabold text-emerald-700 text-lg">{fmt(totalSell)}</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => closeInvoice('نقدي')}
                      disabled={cartLines.length === 0}
                      className="flex-1 min-h-11 rounded-xl bg-emerald-600 text-white text-sm font-bold active:scale-[0.98] transition disabled:opacity-50 flex items-center justify-center gap-1.5"
                    >
                      <Banknote className="w-4 h-4" /> إغلاق نقدي
                    </button>
                    <button
                      type="button"
                      onClick={() => closeInvoice('آجل')}
                      disabled={cartLines.length === 0}
                      className="flex-1 min-h-11 rounded-xl bg-sky-600 text-white text-sm font-bold active:scale-[0.98] transition disabled:opacity-50 flex items-center justify-center gap-1.5"
                    >
                      <CreditCard className="w-4 h-4" /> إغلاق آجل
                    </button>
                  </div>
                  {cartLines.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCart({})}
                      className="w-full min-h-9 rounded-xl bg-slate-100 text-slate-500 text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> تفريغ السلة
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* اختيار المواد */}
          <div className="card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-800 text-sm">اختر المواد</h3>
              <span className="text-xs text-slate-400">{todayISO()}</span>
            </div>
            <div className="relative">
              <Search className="absolute top-1/2 -translate-y-1/2 right-3.5 w-4 h-4 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="بحث سريع عن مادة…"
                className="field-input pr-10"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              {groups.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGroupFilter(g)}
                  className={`shrink-0 min-h-9 px-4 rounded-full text-sm font-bold border transition ${
                    groupFilter === g
                      ? 'bg-sky-600 border-sky-600 text-white shadow'
                      : 'bg-white border-slate-300 text-slate-600'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {visibleItems.length === 0 && (
                <p className="text-slate-400 text-sm text-center py-3">لا توجد مواد مطابقة</p>
              )}
              {visibleItems.map((i) => {
                const qty = cart[i.item_code] ?? 0;
                return (
                  <div
                    key={i.item_code}
                    className={`rounded-xl border p-3 transition ${
                      qty > 0 ? 'border-emerald-400 bg-emerald-50/50' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 text-sm truncate">{i.item_name}</p>
                        <p className="text-[11px] text-slate-400">
                          {i.category} · <span className="font-bold text-emerald-700">{fmt(i.sale_price)}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setQty(i.item_code, qty - 1)}
                          className="w-9 h-9 rounded-lg bg-slate-200 text-slate-600 text-lg font-bold active:scale-90 transition"
                          aria-label="إنقاص"
                        >
                          −
                        </button>
                        <span className="w-8 text-center font-extrabold">{qty}</span>
                        <button
                          type="button"
                          onClick={() => setQty(i.item_code, qty + 1)}
                          className="w-9 h-9 rounded-lg bg-emerald-600 text-white text-lg font-bold active:scale-90 transition"
                          aria-label="زيادة"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* إغلاق الفاتورة */}
          <div className="card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700">إجمالي الفاتورة</span>
              <span className="font-extrabold text-emerald-700 text-lg">{fmt(totalSell)}</span>
            </div>
            <div>
              <label className="field-label" htmlFor="cust-name">اسم الزبون (مطلوب عند الإغلاق الآجل)</label>
              <input
                id="cust-name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="مثال: أبو أحمد"
                className="field-input"
              />
            </div>
            {payError && (
              <p className="text-rose-600 text-sm font-semibold bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {payError}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => closeInvoice('نقدي')}
                disabled={cartLines.length === 0}
                className="flex-1 min-h-12 rounded-xl bg-emerald-600 text-white font-bold shadow-md shadow-emerald-600/25 active:scale-[0.98] transition disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2"
              >
                <Banknote className="w-5 h-5" /> إغلاق نقدي
              </button>
              <button
                type="button"
                onClick={() => closeInvoice('آجل')}
                disabled={cartLines.length === 0}
                className="flex-1 min-h-12 rounded-xl bg-sky-600 text-white font-bold shadow-md shadow-sky-600/25 active:scale-[0.98] transition disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2"
              >
                <CreditCard className="w-5 h-5" /> إغلاق آجل
              </button>
            </div>
            {cartLines.length > 0 && (
              <button
                type="button"
                onClick={() => setCart({})}
                className="w-full min-h-10 rounded-xl bg-slate-100 text-slate-500 text-sm font-bold flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" /> تفريغ السلة
              </button>
            )}
          </div>

          {/* سجل الفواتير */}
          <div className="card overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 bg-slate-50 border-b border-slate-200">
              <FileText className="w-4 h-4 text-slate-500" />
              <h3 className="font-bold text-slate-700 text-sm">سجل الفواتير المحفوظة</h3>
              <span className="text-xs text-slate-400 mr-auto">اضغط لعرض التفاصيل</span>
            </div>
            {invoices.length === 0 ? (
              <p className="p-6 text-center text-slate-400 text-sm">لا توجد فواتير محفوظة بعد</p>
            ) : (
              <>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-slate-400 border-b border-slate-100">
                      <th className="text-right font-semibold px-3 py-2">الرقم</th>
                      <th className="text-center font-semibold px-3 py-2">النوع</th>
                      <th className="text-left font-semibold px-3 py-2">الإجمالي</th>
                      <th className="w-8" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {invoices.map((inv) => (
                      <tr
                        key={inv.invoice_no}
                        onClick={() => setOpenInvoice(openInvoice === inv.invoice_no ? null : inv.invoice_no)}
                        className="hover:bg-slate-50 cursor-pointer transition"
                      >
                        <td className="px-3 py-2.5 font-bold text-slate-700" dir="ltr">{inv.invoice_no}</td>
                        <td className="px-3 py-2.5 text-center">
                          <span
                            className={`text-[10px] font-bold rounded-full px-2 py-0.5 border ${
                              inv.pay_type === 'نقدي'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-sky-50 text-sky-700 border-sky-200'
                            }`}
                          >
                            {inv.pay_type}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-left font-bold text-emerald-700">{fmt(inv.total)}</td>
                        <td className="px-1 text-slate-400">
                          {openInvoice === inv.invoice_no ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronLeft className="w-4 h-4" />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {invoices
                  .filter((inv) => inv.invoice_no === openInvoice)
                  .map((inv) => (
                    <div key={inv.invoice_no} className="p-4 bg-slate-50 border-t border-slate-200 text-sm space-y-1.5">
                      <p className="font-bold text-slate-700">
                        تفاصيل {inv.invoice_no}
                        {inv.customer_name && <span className="text-slate-400 font-normal"> — الزبون: {inv.customer_name}</span>}
                      </p>
                      {inv.lines.map((l, idx) => {
                        const it = items.find((i) => i.item_code === l.item_code);
                        return (
                          <div key={idx} className="flex justify-between text-slate-600">
                            <span>
                              {it?.item_name ?? l.item_code} × {l.qty}
                            </span>
                            <span className="font-bold">{fmt(l.sale_price * l.qty)}</span>
                          </div>
                        );
                      })}
                      <div className="flex justify-between border-t border-slate-200 pt-1.5 font-extrabold text-slate-800">
                        <span>الإجمالي</span>
                        <span>{fmt(inv.total)}</span>
                      </div>
                    </div>
                  ))}
              </>
            )}
          </div>
        </>
      ) : (
        <div className="card p-4 space-y-4">
          <div>
            <label className="field-label" htmlFor="exp-date">التاريخ</label>
            <input
              id="exp-date"
              type="date"
              value={expDate}
              onChange={(e) => setExpDate(e.target.value)}
              className="field-input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="exp-title">اسم المصروف</label>
            <input
              id="exp-title"
              type="text"
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
              placeholder="مثال: فاتورة كهرباء"
              className="field-input"
            />
          </div>

          <div>
            <span className="field-label">الفئة</span>
            <div className="grid grid-cols-4 gap-2">
              {EXPENSE_CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setExpCat(c)}
                  className={`min-h-11 rounded-xl text-sm font-bold border transition ${
                    expCat === c
                      ? 'bg-emerald-600 border-emerald-600 text-white shadow'
                      : 'bg-white border-slate-300 text-slate-600'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="exp-amount">المبلغ</label>
            <input
              id="exp-amount"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              placeholder="0.00"
              className="field-input text-lg font-bold"
            />
          </div>

          <button
            type="button"
            onClick={handleSaveExpense}
            disabled={!expTitle.trim() || !parseFloat(expAmount) || expDone}
            className="btn-primary"
          >
            {expDone ? (
              <span className="flex items-center justify-center gap-2">
                <Check className="w-5 h-5" /> تم الحفظ
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <ReceiptText className="w-5 h-5" /> حفظ المصروف
              </span>
            )}
          </button>

          <p className="text-center text-xs text-slate-400">
            مصاريف مسجلة في هذا اليوم: {todayExpensesCount}
          </p>
        </div>
      )}
    </div>
  );
}
