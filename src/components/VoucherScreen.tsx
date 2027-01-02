import { useState } from 'react';
import { Lock, Plus, Trash2 } from 'lucide-react';
import { Account, Item, Purchase, Voucher, VoucherType, JournalLine, PayType } from '@/types';
import { fmt } from '@/data';
import { suggestChildCode } from '@/accounts';
import { balances, avgCost, unitOf } from '@/stock';

export const VOUCHERS = {
  transfer: { title: 'سند مناقلة', prefix: 'TRF' },
  damage: { title: 'سند تلف', prefix: 'DMG' },
  purchase_return: { title: 'مرتجع مشتريات', prefix: 'PUR-RET' },
  sales_return: { title: 'مرتجع مبيعات', prefix: 'SAL-RET' },
};
const REASONS = ['انتهاء صلاحية', 'كسر/ضرر', 'سوء تخزين', 'عجز جرد'];

interface Props {
  type: VoucherType;
  items: Item[];
  accounts: Account[];
  purchases: Purchase[];
  vouchers: Voucher[];
  onAddAccounts: (a: Account[]) => void;
  onSave: (v: Voucher) => void;
}

const pad = (n: number) => String(n).padStart(2, '0');
const round = (n: number) => Math.round(n * 100) / 100;
const empty = { item_code: '', qty: '', price: '' };

export default function VoucherScreen({ type, items, accounts, purchases, vouchers, onAddAccounts, onSave }: Props) {
  const [opened, setOpened] = useState(() => new Date());
  const date = `${opened.getFullYear()}-${pad(opened.getMonth() + 1)}-${pad(opened.getDate())}`;
  const time = `${pad(opened.getHours())}:${pad(opened.getMinutes())}`;
  let no = `${VOUCHERS[type].prefix}-${date.slice(2).replace(/-/g, '')}`;
  for (let i = 2, base = no; vouchers.some((v) => v.no === no); i++) no = `${base}-${i}`;

  const stores = accounts.filter((a) => a.parent_code === '112');
  const [from, setFrom] = useState(stores[0]?.code ?? '');
  const [to, setTo] = useState('');
  const [pay, setPay] = useState<PayType>('آجل');
  const [party, setParty] = useState('');
  const [reason, setReason] = useState(REASONS[0]);
  const [ref, setRef] = useState('');
  const [note, setNote] = useState('');
  const [lines, setLines] = useState([empty]);
  const [msg, setMsg] = useState({ ok: false, text: '' });

  const transfer = type === 'transfer';
  const damage = type === 'damage';
  const pReturn = type === 'purchase_return';
  const sReturn = type === 'sales_return';
  const isReturn = pReturn || sReturn;
  const parties = accounts.filter((a) => a.parent_code === (sReturn ? '113' : '211'));
  const bal = balances(accounts, purchases, vouchers);
  const itemOf = (code: string) => items.find((i) => i.item_code === code);
  const priceOf = (code: string) => {
    const i = itemOf(code);
    if (!i) return '';
    return String(sReturn ? i.sale_price : pReturn ? i.last_purchase_price ?? i.unit_cost : i.unit_cost);
  };
  const total = round(lines.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.price) || 0), 0));
  const setLine = (n: number, patch: Partial<typeof empty>) => setLines(lines.map((l, j) => (j === n ? { ...l, ...patch } : l)));
  const fail = (text: string) => setMsg({ ok: false, text });

  const save = () => {
    if (!from) return fail('اختر المستودع');
    if (transfer && (!to || to === from)) return fail('اختر مستودع وجهة مختلفاً عن المصدر');
    if (isReturn && (pay === 'آجل' || pReturn) && !party) return fail(sReturn ? 'اختر الزبون' : 'اختر المورد');
    if (!lines.length || lines.some((l) => !l.item_code || !(Number(l.qty) > 0) || (!transfer && !(Number(l.price) > 0))))
      return fail('كل سطر يحتاج مادة وكمية' + (transfer ? '' : ' وسعراً') + ' أكبر من صفر');
    if (!sReturn) {
      for (const l of lines) {
        const need = lines.filter((x) => x.item_code === l.item_code).reduce((s, x) => s + Number(x.qty), 0);
        const have = bal.get(`${from}|${l.item_code}`)?.qty ?? 0;
        if (need > have) return fail(`الكمية غير متوفرة: ${itemOf(l.item_code)?.item_name} (المتاح ${have})`);
      }
    }
    const done = lines.map((l) => ({
      item_code: l.item_code,
      qty: Number(l.qty),
      price: transfer ? avgCost(bal.get(`${from}|${l.item_code}`)) : Number(l.price),
      cost: sReturn ? itemOf(l.item_code)?.unit_cost ?? 0 : 0,
    }));
    const amount = round(done.reduce((s, l) => s + l.qty * l.price, 0));

    const created: Account[] = [];
    const ensure = (parent: string, name: string, match: string, nature: Account['nature']) => {
      const found = accounts.find((a) => a.parent_code === parent && a.name.includes(match));
      if (found) return found.code;
      const code = suggestChildCode(accounts, parent);
      created.push({ code, name, parent_code: parent, account_kind: 'فرعي', nature });
      return code;
    };
    const debit =
      transfer ? to :
      damage ? ensure('5', 'مصاريف التلف والخسائر', 'التلف', 'مدين') :
      sReturn ? ensure('4', 'مردودات المبيعات', 'مردودات المبيعات', 'مدين') :
      pay === 'نقدي' ? '111' : party;
    const credit = sReturn ? (pay === 'نقدي' ? '111' : party) : from;
    const journal: JournalLine[] = [
      { account_code: debit, debit: amount, credit: 0 },
      { account_code: credit, debit: 0, credit: amount },
    ];
    if (created.length) onAddAccounts(created);
    onSave({
      no, type, date, time, currency: 'SY', warehouse_code: from,
      to_code: transfer ? to : undefined,
      pay_type: isReturn ? pay : undefined,
      party_code: isReturn ? party || undefined : undefined,
      reason: damage ? reason : undefined,
      ref: ref.trim(), note: note.trim(), lines: done, total: amount, journal,
    });
    setLines([empty]); setNote(''); setRef(''); setOpened(new Date());
    setMsg({ ok: true, text: `تم حفظ السند ${no}` });
  };

  const select = (label: string, value: string, set: (v: string) => void, list: Account[]) => (
    <div>
      <label className="field-label">{label}</label>
      <select className="field-input" value={value} onChange={(e) => set(e.target.value)}>
        <option value="">— اختر —</option>
        {list.map((a) => <option key={a.code} value={a.code}>{a.name}</option>)}
      </select>
    </div>
  );

  return (
    <div className="space-y-3">
      <h2 className="font-extrabold text-slate-800">{VOUCHERS[type].title} — {no}</h2>
      <p className="field-input bg-slate-100 text-slate-500 flex items-center gap-2"><Lock className="w-4 h-4" />{date} — {time}</p>
      {isReturn && (
        <div className="grid grid-cols-2 gap-2">
          {(['آجل', 'نقدي'] as PayType[]).map((p) => (
            <button key={p} type="button" onClick={() => setPay(p)}
              className={`rounded-xl border py-2.5 text-xs font-bold ${pay === p ? 'bg-emerald-600 text-white border-emerald-600' : 'text-slate-500 border-slate-200'}`}>
              {p === 'آجل' ? `آجل - خصم ذمة ${sReturn ? 'زبون' : 'مورد'}` : sReturn ? 'نقدي - رد من الصندوق' : 'نقدي - استرداد للصندوق'}
            </button>
          ))}
        </div>
      )}
      {isReturn && select(sReturn ? 'الزبون' : 'المورد', party, setParty, parties)}
      {select(transfer ? 'من مستودع' : sReturn ? 'المستودع المستلم' : 'المستودع', from, setFrom, stores)}
      {transfer && select('إلى مستودع', to, setTo, stores.filter((a) => a.code !== from))}
      {damage && (
        <div>
          <label className="field-label">سبب التلف</label>
          <select className="field-input" value={reason} onChange={(e) => setReason(e.target.value)}>
            {REASONS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </div>
      )}
      {isReturn && <input className="field-input" placeholder="رقم الفاتورة الأصلية (اختياري)" value={ref} onChange={(e) => setRef(e.target.value)} />}

      {lines.map((l, n) => (
        <div key={n} className="card p-3 space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-slate-500">#{n + 1}</span>
            <select aria-label="المادة" className="field-input flex-1" value={l.item_code}
              onChange={(e) => setLine(n, { item_code: e.target.value, price: priceOf(e.target.value) })}>
              <option value="">— اسم المادة —</option>
              {items.map((i) => <option key={i.item_code} value={i.item_code}>{i.item_name}</option>)}
            </select>
            <button type="button" aria-label="حذف السطر" className="text-rose-600 p-1" onClick={() => setLines(lines.filter((_, j) => j !== n))}>
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
          <div className={`grid gap-2 ${transfer ? 'grid-cols-2' : 'grid-cols-4'}`}>
            <div>
              <label className="field-label">الكمية</label>
              <input aria-label="الكمية" className="field-input" type="number" inputMode="decimal" value={l.qty} onChange={(e) => setLine(n, { qty: e.target.value })} />
            </div>
            <div>
              <label className="field-label">الوحدة</label>
              <p className="py-3 text-sm">{l.item_code ? unitOf(itemOf(l.item_code)) : '—'}</p>
            </div>
            {!transfer && (
              <>
                <div>
                  <label className="field-label">{damage ? 'التكلفة' : sReturn ? 'سعر البيع' : 'سعر الشراء'}</label>
                  <input aria-label="السعر" className="field-input" type="number" inputMode="decimal" value={l.price} onChange={(e) => setLine(n, { price: e.target.value })} />
                </div>
                <div>
                  <label className="field-label">الإجمالي</label>
                  <p className="py-3 text-xs font-bold">{fmt(round((Number(l.qty) || 0) * (Number(l.price) || 0)))}</p>
                </div>
              </>
            )}
          </div>
        </div>
      ))}
      <button type="button" onClick={() => setLines([...lines, empty])} className="w-full flex justify-center items-center gap-1 rounded-xl border border-dashed border-emerald-600 py-2.5 text-sm font-bold text-emerald-700">
        <Plus className="w-4 h-4" />إضافة مادة
      </button>
      <textarea rows={2} className="field-input resize-none" placeholder="ملاحظات" value={note} onChange={(e) => setNote(e.target.value)} />
      {!transfer && <p className="flex justify-between font-extrabold"><span>الإجمالي</span><span>{fmt(total)}</span></p>}
      {msg.text && <p role="alert" className={`rounded-xl p-3 text-sm font-bold ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{msg.text}</p>}
      <button type="button" className="btn-primary" onClick={save}>حفظ السند</button>
    </div>
  );
}
