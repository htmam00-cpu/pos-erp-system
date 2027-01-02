import { useMemo, useRef, useState } from 'react';
import { TrendingUp, PiggyBank, Receipt, Wallet, FileText, Coins, CreditCard, Banknote, DatabaseBackup } from 'lucide-react';
import { Item, Sale, Expense, Invoice, Account, Purchase, Voucher } from '@/types';
import { todayISO, fmt, formatDateAr } from '@/data';

interface Props {
  items: Item[];
  sales: Sale[];
  expenses: Expense[];
  invoices: Invoice[];
  onClearInvoices: () => void;
  onImport?: (invoices: Invoice[]) => void;
  accounts: Account[];
  purchases: Purchase[];
  vouchers: Voucher[];
  onImportVouchers: (v: Voucher[]) => void;
  onImportPurchases: (p: Purchase[], a: Account[]) => void;
}

export default function ReportsScreen({ items, sales, expenses, invoices, onClearInvoices, onImport, accounts, purchases, onImportPurchases, vouchers, onImportVouchers }: Props) {
  const [date, setDate] = useState(todayISO());

  const daySales = sales.filter((s) => s.sale_date === date);
  const dayExpenses = expenses.filter((e) => e.expense_date === date);

  const report = useMemo(() => {
    let totalSales = 0;
    let totalCost = 0;
    for (const s of daySales) {
      totalSales += s.sale_price * s.qty;
      totalCost += s.unit_cost * s.qty;
    }
    const grossProfit = totalSales - totalCost;
    const totalExpenses = dayExpenses.reduce((sum, e) => sum + e.amount, 0);
    const netProfit = grossProfit - totalExpenses;
    return { totalSales, totalCost, grossProfit, totalExpenses, netProfit };
  }, [daySales, dayExpenses]);

  const itemOf = (code: string) => items.find((i) => i.item_code === code);

  // نقدي/آجل على مستوى كل الفواتير
  const cashTotal = invoices.filter((v) => v.pay_type === 'نقدي').reduce((s, v) => s + v.total, 0);
  const creditTotal = invoices.filter((v) => v.pay_type === 'آجل').reduce((s, v) => s + v.total, 0);
  const fileRef = useRef<HTMLInputElement>(null);

  const exportJSON = () => {
    const data = JSON.stringify({ items, sales, expenses, invoices, purchases, vouchers, accounts }, null, 2);
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string);
        if (Array.isArray(parsed?.invoices)) {
          onImport?.(parsed.invoices);
          if (Array.isArray(parsed.vouchers)) onImportVouchers(parsed.vouchers);
          if (Array.isArray(parsed.purchases))
            onImportPurchases(parsed.purchases, Array.isArray(parsed.accounts) ? parsed.accounts : []);
          showToast('تم استيراد البيانات بنجاح');
        } else {
          showToast('ملف غير صالح');
        }
      } catch {
        showToast('ملف غير صالح');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (m: string) => {
    setToastMsg(m);
    window.setTimeout(() => setToastMsg(null), 1800);
  };

  // تجميع الأرباح لكل مادة
  const byItem = useMemo(() => {
    const map = new Map<
      string,
      { item_code: string; name: string; qty: number; revenue: number; cost: number; profit: number }
    >();
    for (const s of daySales) {
      const name = itemOf(s.item_code)?.item_name ?? s.item_code;
      const cur = map.get(s.item_code) ?? {
        item_code: s.item_code,
        name,
        qty: 0,
        revenue: 0,
        cost: 0,
        profit: 0,
      };
      cur.qty += s.qty;
      cur.revenue += s.sale_price * s.qty;
      cur.cost += s.unit_cost * s.qty;
      cur.profit += (s.sale_price - s.unit_cost) * s.qty;
      map.set(s.item_code, cur);
    }
    return Array.from(map.values());
  }, [daySales, items]);

  const cards = [
    { label: 'إجمالي المبيعات', value: report.totalSales, icon: TrendingUp, cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    { label: 'مجمل الربح', value: report.grossProfit, icon: PiggyBank, cls: 'text-sky-700 bg-sky-50 border-sky-200' },
    { label: 'إجمالي المصاريف', value: report.totalExpenses, icon: Receipt, cls: 'text-amber-700 bg-amber-50 border-amber-200' },
    {
      label: 'صافي الربح بعد المصاريف',
      value: report.netProfit,
      icon: Wallet,
      cls: report.netProfit >= 0
        ? 'text-white bg-gradient-to-l from-emerald-600 to-teal-600 border-emerald-600'
        : 'text-white bg-gradient-to-l from-rose-600 to-red-600 border-rose-600',
    },
    {
      label: 'مشتريات اليوم المحدد',
      value: purchases.filter((p) => p.invoice_date === date).reduce((s, p) => s + p.total, 0),
      icon: Receipt,
      cls: 'text-sky-700 bg-sky-50 border-sky-200',
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <label className="field-label" htmlFor="rep-date">التاريخ</label>
        <input
          id="rep-date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="field-input"
        />
        <p className="text-xs text-slate-400 mt-1.5">{formatDateAr(date)}</p>
      </div>

      {/* بطاقات الملخص */}
      <div className="grid grid-cols-2 gap-3">
        {cards.map(({ label, value, icon: Icon, cls }) => (
          <div key={label} className={`rounded-2xl border p-4 ${cls} ${label === 'صافي الربح بعد المصاريف' ? 'col-span-2 shadow-lg shadow-emerald-600/20' : ''}`}>
            <Icon className="w-5 h-5 mb-2 opacity-80" />
            <p className={`text-xs ${label === 'صافي الربح بعد المصاريف' ? 'opacity-90' : 'opacity-70'}`}>{label}</p>
            <p className="text-xl font-extrabold mt-1">{fmt(value)}</p>
          </div>
        ))}
      </div>

      {/* بطاقات النقد والآجل */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border p-4 bg-emerald-50 border-emerald-200 text-emerald-800">
          <Banknote className="w-5 h-5 mb-2 opacity-80" />
          <p className="text-xs opacity-70">مبيعات نقدية (كل الفواتير)</p>
          <p className="text-lg font-extrabold mt-1">{fmt(cashTotal)}</p>
        </div>
        <div className="rounded-2xl border p-4 bg-sky-50 border-sky-200 text-sky-800">
          <CreditCard className="w-5 h-5 mb-2 opacity-80" />
          <p className="text-xs opacity-70">مبيعات آجلة — ذمم</p>
          <p className="text-lg font-extrabold mt-1">{fmt(creditTotal)}</p>
        </div>
      </div>

      {/* جدول مجمل الربح */}
      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 bg-sky-50 border-b border-sky-100">
          <Coins className="w-4 h-4 text-sky-600" />
          <h3 className="font-bold text-slate-700 text-sm">جدول مجمل الربح</h3>
          <span className="text-xs text-slate-400 mr-auto">{date}</span>
        </div>
        {daySales.length === 0 ? (
          <p className="p-6 text-center text-slate-400 text-sm">لا توجد بيانات ربح في هذا اليوم</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-slate-400 border-b border-slate-100">
                    <th className="text-right font-semibold px-3 py-2">المادة</th>
                    <th className="text-center font-semibold px-3 py-2">الكمية</th>
                    <th className="text-center font-semibold px-3 py-2">قيمة المبيعات</th>
                    <th className="text-center font-semibold px-3 py-2">الكلفة</th>
                    <th className="text-left font-semibold px-3 py-2">الربح</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {byItem.map((r) => (
                    <tr key={r.item_code} className="hover:bg-slate-50 transition">
                      <td className="px-3 py-2.5 font-semibold text-slate-700">{r.name}</td>
                      <td className="px-3 py-2.5 text-center text-slate-600">{r.qty}</td>
                      <td className="px-3 py-2.5 text-center text-slate-600">{fmt(r.revenue)}</td>
                      <td className="px-3 py-2.5 text-center text-slate-600">{fmt(r.cost)}</td>
                      <td className="px-3 py-2.5 text-left font-bold text-sky-700">{fmt(r.profit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid grid-cols-3 divide-x divide-x-reverse rtl:divide-x-reverse border-t-2 border-slate-200 bg-slate-50 text-center text-sm">
              <div className="py-2.5">
                <p className="text-[11px] text-slate-400">قيمة المبيعات</p>
                <p className="font-extrabold text-slate-800">{fmt(report.totalSales)}</p>
              </div>
              <div className="py-2.5">
                <p className="text-[11px] text-slate-400">الكلفة</p>
                <p className="font-extrabold text-slate-800">{fmt(report.totalCost)}</p>
              </div>
              <div className="py-2.5">
                <p className="text-[11px] text-slate-400">مجمل الربح</p>
                <p className="font-extrabold text-sky-700">{fmt(report.grossProfit)}</p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* جدول سجل المبيعات */}
      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 bg-slate-50 border-b border-slate-200">
          <FileText className="w-4 h-4 text-slate-500" />
          <h3 className="font-bold text-slate-700 text-sm">سجل المبيعات التفصيلي</h3>
          <span className="text-xs text-slate-400 mr-auto">{daySales.length} حركة</span>
        </div>
        {daySales.length === 0 ? (
          <p className="p-6 text-center text-slate-400 text-sm">لا توجد مبيعات مسجلة في هذا اليوم</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-400 border-b border-slate-100">
                  <th className="text-right font-semibold px-3 py-2">المادة</th>
                  <th className="text-center font-semibold px-3 py-2">الكمية</th>
                  <th className="text-center font-semibold px-3 py-2">السعر</th>
                  <th className="text-left font-semibold px-3 py-2">الإجمالي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {daySales.map((s) => {
                  const it = itemOf(s.item_code);
                  return (
                    <tr key={s.sale_id} className="hover:bg-slate-50 transition">
                      <td className="px-3 py-2.5 font-semibold text-slate-700">
                        {it?.item_name ?? s.item_code}
                      </td>
                      <td className="px-3 py-2.5 text-center text-slate-600">{s.qty}</td>
                      <td className="px-3 py-2.5 text-center text-slate-600">{fmt(s.sale_price)}</td>
                      <td className="px-3 py-2.5 text-left font-bold text-emerald-700">
                        {fmt(s.sale_price * s.qty)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-200 font-extrabold text-slate-800">
                  <td className="px-3 py-2.5" colSpan={3}>الإجمالي</td>
                  <td className="px-3 py-2.5 text-left text-emerald-700">{fmt(report.totalSales)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* جدول المصاريف */}
      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 bg-slate-50 border-b border-slate-200">
          <Receipt className="w-4 h-4 text-slate-500" />
          <h3 className="font-bold text-slate-700 text-sm">المصاريف المسجلة</h3>
          <span className="text-xs text-slate-400 mr-auto">{dayExpenses.length} مصروف</span>
        </div>
        {dayExpenses.length === 0 ? (
          <p className="p-6 text-center text-slate-400 text-sm">لا توجد مصاريف مسجلة في هذا اليوم</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {dayExpenses.map((e) => (
              <li key={e.expense_id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="font-semibold text-slate-700 text-sm">{e.expense_title}</p>
                  <p className="text-xs text-slate-400">{e.category}</p>
                </div>
                <span className="font-bold text-amber-700">{fmt(e.amount)}</span>
              </li>
            ))}
          </ul>
        )}
        {dayExpenses.length > 0 && (
          <div className="flex items-center justify-between px-4 py-2.5 bg-amber-50 border-t border-amber-100 font-extrabold text-amber-800 text-sm">
            <span>إجمالي المصاريف</span>
            <span>{fmt(report.totalExpenses)}</span>
          </div>
        )}
      </div>
      {/* النسخ الاحتياطي */}
      <div className="card p-4 space-y-3">
        <div className="flex items-center gap-2">
          <DatabaseBackup className="w-4 h-4 text-slate-500" />
          <h3 className="font-bold text-slate-700 text-sm">النسخ الاحتياطي وإدارة البيانات</h3>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={exportJSON}
            className="flex-1 min-h-11 rounded-xl bg-slate-800 text-white text-sm font-bold active:scale-[0.98] transition"
          >
            تصدير نسخة (JSON)
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex-1 min-h-11 rounded-xl bg-slate-200 text-slate-700 text-sm font-bold active:scale-[0.98] transition"
          >
            استيراد نسخة
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={importJSON}
          />
        </div>
        <button
          type="button"
          onClick={() => {
            if (window.confirm('سيتم تصفير سجل الفواتير فقط. هل أنت متأكد؟')) {
              onClearInvoices();
              showToast('تم تصفير سجل الفواتير');
            }
          }}
          className="w-full min-h-11 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold active:scale-[0.98] transition"
        >
          تصفير سجل الفواتير فقط
        </button>
      </div>

      {toastMsg && (
        <div className="fixed bottom-24 inset-x-0 flex justify-center z-50 pointer-events-none">
          <div className="bg-slate-900 text-white text-sm font-semibold rounded-full px-4 py-2.5 shadow-xl">{toastMsg}</div>
        </div>
      )}
    </div>
  );
}
