import { useState } from 'react';
import { Search, Pencil, X, PackagePlus, FolderPlus } from 'lucide-react';
import { Item } from '@/types';
import { fmt } from '@/data';

interface Props {
  items: Item[];
  onSave: (item: Item) => void;
}

const emptyForm = { item_code: '', item_name: '', category: '', unit_cost: '', sale_price: '', unit: '' };

export default function ItemsScreen({ items, onSave }: Props) {
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('الكل');
  const [editing, setEditing] = useState<Item | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(emptyForm);
  // المجموعات المضافة يدوياً من داخل النموذج (تُحفظ مع كل حفظ للمادة)
  const [savedGroups, setSavedGroups] = useState<string[]>([]);

  const groups = Array.from(new Set([...items.map((i) => i.category), ...savedGroups]));
  const categories = ['الكل', ...groups];

  const filtered = items.filter(
    (i) =>
      (catFilter === 'الكل' || i.category === catFilter) &&
      (i.item_name.includes(query.trim()) || i.item_code.toLowerCase().includes(query.trim().toLowerCase()))
  );

  const margin = (i: Item) => i.sale_price - i.unit_cost;
  const marginPct = (i: Item) =>
    i.sale_price > 0 ? Math.round((margin(i) / i.sale_price) * 100) : 0;

  const openEdit = (item: Item) => {
    setEditing(item);
    setForm({
      item_code: item.item_code,
      item_name: item.item_name,
      category: item.category,
      unit_cost: String(item.unit_cost),
      sale_price: String(item.sale_price),
      unit: item.unit ?? '',
    });
  };

  const openAdd = () => {
    setAdding(true);
    const nextNum = items.length + 1;
    setForm({
      ...emptyForm,
      item_code: `ITM-${String(nextNum).padStart(3, '0')}`,
      category: groups.length > 0 ? groups[0] : '',
    });
  };

  // إضافة مجموعة جديدة من داخل النموذج: تُحفظ وتُختار فوراً
  const [newGroupMode, setNewGroupMode] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');

  const confirmNewGroup = () => {
    const name = newGroupName.trim();
    if (!name) return;
    if (groups.includes(name)) {
      setForm({ ...form, category: name });
    } else {
      setSavedGroups([...savedGroups, name]);
      setForm({ ...form, category: name });
    }
    setNewGroupName('');
    setNewGroupMode(false);
  };

  const closeForm = () => {
    setEditing(null);
    setAdding(false);
    setForm(emptyForm);
  };

  const submit = () => {
    const unit_cost = parseFloat(form.unit_cost) || 0;
    const sale_price = parseFloat(form.sale_price) || 0;
    if (!form.item_name.trim() || sale_price <= 0) return;
    onSave({
      item_code: form.item_code.trim() || `ITM-${String(items.length + 1).padStart(3, '0')}`,
      item_name: form.item_name.trim(),
      category: form.category.trim() || 'عام',
      unit_cost,
      sale_price,
      unit: form.unit.trim() || 'قطعة',
    });
    closeForm();
  };

  const formValid = form.item_name.trim() !== '' && (parseFloat(form.sale_price) || 0) > 0;

  return (
    <div className="space-y-4">
      <button type="button" onClick={openAdd} className="btn-primary flex items-center justify-center gap-2">
        <PackagePlus className="w-5 h-5" /> إضافة مادة جديدة
      </button>

      <div className="relative">
        <Search className="absolute top-1/2 -translate-y-1/2 right-3.5 w-4 h-4 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="بحث عن مادة…"
          className="field-input pr-10"
        />
      </div>

      {/* فلترة حسب الفئة */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCatFilter(c)}
            className={`shrink-0 min-h-9 px-4 rounded-full text-sm font-bold border transition ${
              catFilter === c
                ? 'bg-emerald-600 border-emerald-600 text-white shadow'
                : 'bg-white border-slate-300 text-slate-600'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.length === 0 && (
          <div className="card p-6 text-center text-slate-400">لا توجد مواد مطابقة</div>
        )}
        {filtered.map((i) => (
          <div key={i.item_code} className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-slate-800 truncate">{i.item_name}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {i.item_code} · {i.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openEdit(i)}
                className="shrink-0 min-h-10 px-4 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm flex items-center gap-1.5 active:scale-95 transition"
              >
                <Pencil className="w-4 h-4" /> تعديل
              </button>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-slate-50 border border-slate-200 py-2">
                <p className="text-[11px] text-slate-400">تكلفة الوحدة</p>
                <p className="font-bold text-slate-700">{fmt(i.unit_cost)}</p>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200 py-2">
                <p className="text-[11px] text-slate-400">سعر البيع</p>
                <p className="font-bold text-emerald-700">{fmt(i.sale_price)}</p>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200 py-2">
                <p className="text-[11px] text-slate-400">هامش الربح</p>
                <p className="font-bold text-slate-700">
                  {fmt(margin(i))}
                  <span className="text-[10px] font-normal text-slate-400"> ({marginPct(i)}%)</span>
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* نافذة الإضافة / التعديل */}
      {(editing || adding) && (
        <div className="fixed inset-0 z-40 flex items-end justify-center">
          <button
            type="button"
            aria-label="إغلاق"
            onClick={closeForm}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          />
          <div className="relative w-full max-w-md bg-white rounded-t-3xl p-5 pb-8 space-y-4 shadow-2xl animate-[slideUp_.25s_ease-out]">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-800">
                {editing ? 'تعديل المادة' : 'إضافة مادة جديدة'}
              </h2>
              <button
                type="button"
                onClick={closeForm}
                className="p-2 rounded-full bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="field-label" htmlFor="f-code">رمز المادة</label>
              <input
                id="f-code"
                value={form.item_code}
                onChange={(e) => setForm({ ...form, item_code: e.target.value })}
                className="field-input"
                dir="ltr"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="f-name">اسم المادة</label>
              <input
                id="f-name"
                value={form.item_name}
                onChange={(e) => setForm({ ...form, item_name: e.target.value })}
                placeholder="مثال: شيك شوكولاتة"
                className="field-input"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="field-label !mb-0" htmlFor="f-cat">المجموعة</label>
                <button
                  type="button"
                  onClick={() => setNewGroupMode((m) => !m)}
                  className="flex items-center gap-1 text-[11px] font-bold rounded-full px-2.5 py-1 bg-sky-50 text-sky-700 border border-sky-200"
                >
                  <FolderPlus className="w-3 h-3" />
                  {newGroupMode ? 'إلغاء' : 'إضافة مجموعة جديدة'}
                </button>
              </div>
              {newGroupMode ? (
                <div className="flex gap-2">
                  <input
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder="اسم المجموعة الجديدة (مثال: مواد تجميل)"
                    className="field-input flex-1"
                    autoFocus
                    onKeyDown={(e) => e.key === 'Enter' && confirmNewGroup()}
                  />
                  <button
                    type="button"
                    onClick={confirmNewGroup}
                    disabled={!newGroupName.trim()}
                    className="min-h-12 px-4 rounded-xl bg-emerald-600 text-white text-sm font-bold disabled:opacity-50"
                  >
                    حفظ
                  </button>
                </div>
              ) : (
                <select
                  id="f-cat"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="field-input"
                >
                  <option value="">اختر المجموعة…</option>
                  {groups.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="field-label" htmlFor="f-cost">تكلفة الوحدة</label>
                <input
                  id="f-cost"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={form.unit_cost}
                  onChange={(e) => setForm({ ...form, unit_cost: e.target.value })}
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label" htmlFor="f-price">سعر البيع</label>
                <input
                  id="f-price"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={form.sale_price}
                  onChange={(e) => setForm({ ...form, sale_price: e.target.value })}
                  className="field-input"
                />
              </div>
            </div>

            <input className="field-input" placeholder="الوحدة (قطعة، كيلو، علبة...)" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
            <button type="button" onClick={submit} disabled={!formValid} className="btn-primary">
              حفظ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
