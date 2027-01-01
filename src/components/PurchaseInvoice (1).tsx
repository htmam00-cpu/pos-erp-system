import { useState } from 'react';
import { Lock, Plus, Trash2 } from 'lucide-react';
import { Account, Item, Purchase, JournalLine } from '@/types';
import { fmt, CURRENCY } from '@/data';
import { suggestChildCode } from '@/accounts';

export const WAREHOUSES = ['المستودع الرئيسي'];
const CASH_SUPPLIER = 'مشتريات نقدية';
const SUPPLIERS = '211';
const STOCK = '112';
const CASH = '111';

interface Props {
  items: Item[];
  accounts: Account[];
  purchases: Purchase[];
  onAddAccounts: (a: Account[]) => void;
  onPost: (p: Purchase) => void;
}

const pad = (n: number) => String(n).padStart(2, '0');
const round = (n: number) => Math.round(n * 100) / 100;

export default function PurchaseInvoice({ items, accounts, purchases, onAddAccounts, onPost }: Props) {
  // لحظة فتح الفاتورة بالتوقيت المحلي
  const [opened] = useState(() => new Date());
  const date = `${opened.getFullYear()}-${pad(opened.getMonth() + 1)}-${pad(opened.getDate())}`;
  const time = `${pad(opened.getHours())}:${pad(opened.getMinutes())}`;
  const [no, setNo] = useState(() => {
    const base = `PUR-${date.slice(2).replace(/-/g, '')}`;
    let n = base;
    for (let i = 2; purchases.some((p) => p.invoice_no === n); i++) n = `${base}-${i}`;
    return n;
  });
  const [pay, setPay] = useState<'نقدي' | 'آجل'>('نقدي');
  const [supplier, setSupplier] = useState('');
  const [newSupplier, setNewSupplier] = useState('');
  const [warehouse, setWarehouse] = useState(() => accounts.find((a) => a.parent_code === STOCK)?.name ?? WAREHOUSES[0]);
  const stores = accounts.filter((a) => a.parent_code === STOCK).map((a) => a.name);
  const [note, setNote] = useState('');
  const [lines, setLines] = useState([{ item_code: '', qty: '', price: '' }]);
  const [error, setError] = useState('');

  const suppliers = accounts.filter((a) => a.parent_code === SUPPLIERS && a.name !== CASH_SUPPLIER);
  const total = round(lines.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.price) || 0), 0));
  const setLine = (i: number, patch: Partial<(typeof lines)[number]>) =>
    setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  // يرجع الحساب الفرعي بالاسم، أو يجهّز حساباً جديداً تحت الأب
  const ensure = (parent: string, name: string, created: Account[]): Account => {
    const all = [...accounts, ...created];
    const found = all.find((a) => a.parent_code === parent && a.name === name);
    if (found) return found;
    const account: Account = {
      code: suggestChildCode(all, parent),
      name,
      parent_code: parent,
      account_kind: 'فرعي',
      nature: parent === SUPPLIERS ? 'دائن' : 'مدين',
    };
    created.push(account);
    return account;
  };

  const addSupplier = () => {
    const name = newSupplier.trim();
    if (!name || name === CASH_SUPPLIER) return;
    const created: Account[] = [];
    const account = ensure(SUPPLIERS, name, created);
    if (created.length) onAddAccounts(created);
    setSupplier(account.code);
    setNewSupplier('');
    setError('');
  };

  const post = () => {
    const chosen = suppliers.find((a) => a.code === supplier);
    if (pay === 'آجل' && !chosen) return setError('يجب تحديد اسم المورد عند الشراء الآجل');
    if (!no.trim()) return setError('رقم الفاتورة مطلوب');
    if (purchases.some((p) => p.invoice_no === no.trim())) return setError('رقم الفاتورة مستخدم من قبل');
    if (lines.length === 0 || lines.every((l) => !l.item_code)) return setError('الفاتورة فارغة');
    if (lines.some((l) => !l.item_code || !(Number(l.qty) > 0) || !(Number(l.price) > 0)))
      return setError('كل سطر يحتاج مادة وكمية وسعر شراء أكبر من صفر');

    const created: Account[] = [];
    const stock = ensure(STOCK, warehouse, created);
    const party = pay === 'نقدي' ? ensure(SUPPLIERS, CASH_SUPPLIER, created) : chosen!;
    const journal: JournalLine[] = [
      { account_code: stock.code, debit: total, credit: 0 },
      { account_code: party.code, debit: 0, credit: total },
    ];
    if (pay === 'نقدي')
      journal.push(
        { account_code: party.code, debit: total, credit: 0 },
        { account_code: CASH, debit: 0, credit: total }
      );
    if (created.length) onAddAccounts(created);
    onPost({
      invoice_no: no.trim(),
      invoice_date: date,
      invoice_time: time,
      pay_type: pay,
      supplier_code: party.code,
      supplier_name: party.name,
      warehouse,
      note: note.trim(),
      lines: lines.map((l) => ({ item_code: l.item_code, qty: Number(l.qty), price: Number(l.price) })),
      total,
      journal,
    });
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="field-label">رقم الفاتورة</label>
        <input className="field-input" value={no} onChange={(e) => setNo(e.target.value)} />
      </div>
      <div>
        <label className="field-label flex items-center gap-1"><Lock className="w-3.5 h-3.5" />التاريخ والوقت</label>
        <input className="field-input bg-slate-100 text-slate-500" disabled value={`${date} — ${time}`} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {(['نقدي', 'آجل'] as const).map((p) => (
          <button key={p} type="button" onClick={() => { setPay(p); setError(''); }}
            className={`rounded-xl border py-2.5 text-sm font-bold ${pay === p ? 'bg-emerald-600 text-white border-emerald-600' : 'text-slate-500 border-slate-200'}`}>
            {p === 'نقدي' ? 'نقدي (من الصندوق)' : 'آجل (ذمة مورد)'}
          </button>
        ))}
      </div>
      <div>
        <label className="field-label">المورد{pay === 'آجل' && ' *'}</label>
        {pay === 'نقدي' ? (
          <input className="field-input bg-slate-100 text-slate-500" disabled value={CASH_SUPPLIER} />
        ) : (
          <>
            <select className="field-input" value={supplier} onChange={(e) => { setSupplier(e.target.value); setError(''); }}>
              <option value="">— اختر المورد —</option>
              {suppliers.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
            </select>
            <div className="flex gap-2 mt-2">
              <input className="field-input" placeholder="اسم مورد جديد" value={newSupplier} onChange={(e) => setNewSupplier(e.target.value)} />
              <button type="button" onClick={addSupplier} className="shrink-0 rounded-xl border border-emerald-600 text-emerald-700 font-bold px-3 text-sm">إضافة</button>
            </div>
          </>
        )}
      </div>
      <div>
        <label className="field-label">المستودع المستلم</label>
        <select className="field-input" value={warehouse} onChange={(e) => setWarehouse(e.target.value)}>
          {(stores.length ? stores : WAREHOUSES).map((w) => <option key={w}>{w}</option>)}
        </select>
      </div>

      {lines.map((l, i) => (
        <div key={i} className="rounded-xl border border-slate-200 p-3 space-y-2">
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <label className="field-label">المادة</label>
              <select className="field-input" value={l.item_code} onChange={(e) => setLine(i, { item_code: e.target.value })}>
                <option value="">— اختر المادة —</option>
                {items.map((it) => <option key={it.item_code} value={it.item_code}>{it.item_name}</option>)}
              </select>
            </div>
            <button type="button" aria-label="حذف السطر" onClick={() => setLines(lines.filter((_, j) => j !== i))} className="p-3 text-rose-600">
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="field-label">الكمية</label>
              <input className="field-input" type="number" inputMode="decimal" min="0" value={l.qty} onChange={(e) => setLine(i, { qty: e.target.value })} />
            </div>
            <div>
              <label className="field-label">سعر الشراء</label>
              <input className="field-input" type="number" inputMode="decimal" min="0" value={l.price} onChange={(e) => setLine(i, { price: e.target.value })} />
            </div>
            <div>
              <label className="field-label">الإجمالي</label>
              <p className="py-3 text-sm font-bold text-slate-700">{fmt(round((Number(l.qty) || 0) * (Number(l.price) || 0)))}</p>
            </div>
          </div>
        </div>
      ))}
      <button type="button" onClick={() => setLines([...lines, { item_code: '', qty: '', price: '' }])}
        className="w-full flex items-center justify-center gap-1 rounded-xl border border-dashed border-emerald-600 py-2.5 text-sm font-bold text-emerald-700">
        <Plus className="w-4 h-4" />إضافة مادة
      </button>
      <div>
        <label className="field-label">ملاحظات (اختياري)</label>
        <textarea rows={2} className="field-input resize-none" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <div className="flex justify-between font-extrabold text-slate-800">
        <span>إجمالي الفاتورة ({CURRENCY})</span><span>{fmt(total)}</span>
      </div>
      {error && <p role="alert" className="rounded-xl bg-rose-50 text-rose-700 text-sm font-bold p-3">{error}</p>}
      <button type="button" onClick={post} className="btn-primary">ترحيل الفاتورة</button>
    </div>
  );
}
