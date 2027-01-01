import { useState } from 'react';
import { Account, Tab } from '@/types';

export const CARD_KINDS = {
  warehouses: { title: 'المستودعات', one: 'مستودع', parent: '112' },
  customers: { title: 'الزبائن', one: 'زبون', parent: '113' },
  suppliers: { title: 'الموردون', one: 'مورد', parent: '211' },
};
export type CardKind = keyof typeof CARD_KINDS;
export const isCardKind = (t: Tab): t is CardKind => t in CARD_KINDS;
export const CASH_SUPPLIER = 'مشتريات نقدية';

interface Props {
  kind: CardKind;
  accounts: Account[];
  onAdd: (parent: string, name: string) => void;
  onRename: (code: string, name: string) => void;
}

export default function CardsScreen({ kind, accounts, onAdd, onRename }: Props) {
  const { title, one, parent } = CARD_KINDS[kind];
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');
  // البطاقة هي الحساب الفرعي نفسه: رقمه هو accountId و accountCode
  const cards = accounts.filter((a) => a.parent_code === parent && a.name !== CASH_SUPPLIER);

  const submit = () => {
    const n = name.trim();
    if (!n) return setError('الاسم مطلوب');
    if (n === CASH_SUPPLIER || cards.some((c) => c.name === n && c.code !== editing))
      return setError('الاسم مستخدم من قبل');
    if (editing) onRename(editing, n);
    else onAdd(parent, n);
    setName('');
    setEditing(null);
    setError('');
  };

  return (
    <div className="space-y-3">
      <h2 className="font-bold text-slate-700">{title}</h2>
      <div className="card p-3 space-y-2">
        <input className="field-input" placeholder={`اسم ال${one}`} value={name} onChange={(e) => setName(e.target.value)} />
        {error && <p className="text-sm font-bold text-rose-600">{error}</p>}
        <button type="button" className="btn-primary" onClick={submit}>
          {editing ? 'حفظ الاسم' : `إضافة ${one}`}
        </button>
      </div>
      {cards.length === 0 && <p className="text-sm text-slate-400">لا توجد بطاقات بعد</p>}
      {cards.map((c) => (
        <div key={c.code} className="card p-3 flex items-center justify-between gap-2">
          <div>
            <p className="font-bold text-slate-800">{c.name}</p>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 rounded-full px-2 py-0.5">
              حساب {c.code}
            </span>
          </div>
          <button type="button" className="text-sm font-bold text-sky-700" onClick={() => { setEditing(c.code); setName(c.name); }}>
            تعديل
          </button>
        </div>
      ))}
    </div>
  );
}
