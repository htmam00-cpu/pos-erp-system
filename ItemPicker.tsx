import { useState } from 'react';
import { Search, Plus } from 'lucide-react';
import { Item } from '@/types';
import { fmt } from '@/data';

interface Props {
  items: Item[];
  value: string;
  onChange: (itemCode: string) => void;
}

export default function ItemPicker({ items, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = items.find((i) => i.item_code === value) ?? null;

  const filtered = items.filter(
    (i) =>
      i.item_name.includes(query.trim()) ||
      i.item_code.toLowerCase().includes(query.trim().toLowerCase())
  );

  const pick = (code: string) => {
    onChange(code);
    setOpen(false);
    setQuery('');
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="field-input flex items-center justify-between text-right"
      >
        {selected ? (
          <span>
            <span className="font-bold">{selected.item_name}</span>
            <span className="text-slate-400 text-sm mr-2">({selected.item_code})</span>
          </span>
        ) : (
          <span className="text-slate-400">اختر المادة…</span>
        )}
        <Search className="w-5 h-5 text-slate-400 shrink-0" />
      </button>

      {open && (
        <div className="absolute z-20 mt-2 w-full rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden">
          <div className="p-2 border-b border-slate-100">
            <div className="relative">
              <Search className="absolute top-1/2 -translate-y-1/2 right-3 w-4 h-4 text-slate-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="بحث سريع باسم المادة أو الرمز…"
                className="w-full min-h-11 rounded-lg border border-slate-200 bg-slate-50 pr-9 pl-3 text-base focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
          <ul className="max-h-60 overflow-y-auto divide-y divide-slate-100">
            {filtered.length === 0 && (
              <li className="px-4 py-3 text-slate-400 text-sm">لا توجد نتائج مطابقة</li>
            )}
            {filtered.map((i) => (
              <li key={i.item_code}>
                <button
                  type="button"
                  onClick={() => pick(i.item_code)}
                  className={`w-full px-4 py-3 flex items-center justify-between text-right hover:bg-emerald-50 transition ${
                    i.item_code === value ? 'bg-emerald-50' : ''
                  }`}
                >
                  <span>
                    <span className="block font-semibold text-slate-800">{i.item_name}</span>
                    <span className="block text-xs text-slate-400">{i.item_code} · {i.category}</span>
                  </span>
                  <span className="text-emerald-700 font-bold text-sm">{fmt(i.sale_price)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {value && <input type="hidden" value={value} />}
      {/* زر الإضافة السريعة يظهر فقط عند عدم وجود نتيجة بحث */}
      {open && filtered.length === 0 && query.trim() !== '' && (
        <div className="p-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => pick(query.trim())}
            className="w-full min-h-11 rounded-lg bg-slate-100 text-slate-700 font-semibold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> استخدام الاسم المدخل
          </button>
        </div>
      )}
    </div>
  );
}
