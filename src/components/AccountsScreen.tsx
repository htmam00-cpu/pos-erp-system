import { useMemo, useState } from 'react';
import {
  Search,
  ChevronDown,
  ChevronLeft,
  FolderTree,
  Plus,
  Trash2,
  X,
  CheckCircle2,
  Ban,
  Wallet,
  Landmark,
  TrendingDown,
  Receipt,
  XCircle,
  Pencil,
  Lock,
  Wand2,
} from 'lucide-react';
import { Account, AccountKind, AccountNature } from '@/types';

/** استنتاج طبيعة الحساب من فرعه الجذري: 1/5 مدين، 2/3/4 دائن */
function inferNature(rootCode: string): AccountNature {
  return rootCode === '1' || rootCode === '5' ? 'مدين' : 'دائن';
}

function rootCodeOf(code: string): string {
  return code.charAt(0);
}
import {
  accountStorage,
  buildTree,
  isPostableAccount,
  parentCandidates,
  suggestChildCode,
  validateAccount,
  canDeleteAccount,
  AccountNode,
} from '@/accounts';

interface Props {
  accounts: Account[];
  setAccounts: (next: Account[]) => void;
  locked: Set<string>;
}

const kindBadge = (kind: AccountKind) =>
  kind === 'تجميعي' ? (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold rounded-full px-2 py-0.5 bg-amber-100 text-amber-700 border border-amber-200">
      <Ban className="w-3 h-3" /> لا يقبل الترحيل
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold rounded-full px-2 py-0.5 bg-emerald-100 text-emerald-700 border border-emerald-200">
      <CheckCircle2 className="w-3 h-3" /> يقبل الترحيل
    </span>
  );

const natureBadge = (nature: AccountNature) =>
  nature === 'مدين' ? (
    <span className="text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 rounded-full px-2 py-0.5">
      مدين
    </span>
  ) : (
    <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-full px-2 py-0.5">
      دائن
    </span>
  );

const ROOT_ICONS = [Wallet, Landmark, Landmark, TrendingDown, Receipt];

export default function AccountsScreen({ accounts, setAccounts, locked }: Props) {
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [showForm, setShowForm] = useState(false);
  const [manualNature, setManualNature] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    parent_code: '',
    account_kind: 'فرعي' as AccountKind,
    nature: 'مدين' as AccountNature,
  });

  const tree = useMemo(() => buildTree(accounts), [accounts]);
  const parents = useMemo(() => parentCandidates(accounts), [accounts]);

  // البحث: إظهار العقد المطابقة مع سلسلة آبائها
  const q = query.trim();
  const matches = (n: AccountNode): boolean =>
    !q || n.name.includes(q) || n.code.startsWith(q) || n.children.some(matches);

  const toggle = (code: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });

  const openAdd = () => {
    const firstParent = parents[0];
    setForm({
      code: firstParent ? suggestChildCode(accounts, firstParent.code) : '',
      name: '',
      parent_code: firstParent?.code ?? '',
      account_kind: 'فرعي',
      nature: firstParent ? inferNature(rootCodeOf(firstParent.code)) : 'مدين',
    });
    setManualNature(false);
    setError(null);
    setShowForm(true);
  };

  const onParentChange = (parentCode: string) => {
    const parent = accounts.find((a) => a.code === parentCode);
    setForm((f) => ({
      ...f,
      parent_code: parentCode,
      // الطبيعة تُستنتج من الفرع الجذري وتُحدث تلقائياً ما لم يكن التعديل اليدوي مفعلاً
      nature:
        manualNature && parent
          ? f.nature
          : parent
            ? inferNature(rootCodeOf(parent.code))
            : f.nature,
      code: parentCode ? suggestChildCode(accounts, parentCode) : f.code,
    }));
  };

  const toggleManualNature = () => {
    const parent = accounts.find((a) => a.code === form.parent_code);
    setManualNature((m) => {
      if (m && parent) {
        // إيقاف التعديل اليدوي: العودة فوراً للقيمة التلقائية المستنتجة
        setForm((f) => ({ ...f, nature: inferNature(rootCodeOf(parent.code)) }));
      }
      return !m;
    });
  };

  const submit = () => {
    const err = validateAccount(accounts, form);
    if (err) {
      setError(err);
      return;
    }
    const next: Account[] = [
      ...accounts,
      {
        code: form.code.trim(),
        name: form.name.trim(),
        parent_code: form.parent_code || null,
        account_kind: form.account_kind,
        nature: form.nature,
      },
    ];
    setAccounts(next);
    accountStorage.save(next);
    setShowForm(false);
  };

  const remove = (code: string) => {
    if (locked.has(code) || !canDeleteAccount(accounts, code)) return;
    const next = accounts.filter((a) => a.code !== code);
    setAccounts(next);
    accountStorage.save(next);
  };

  const renderNode = (n: AccountNode, depth: number): React.ReactNode => {
    const hasChildren = n.children.length > 0;
    const isOpen = !collapsed.has(n.code);
    const Icon = depth === 0 ? ROOT_ICONS[parseInt(n.code, 10) - 1] ?? FolderTree : undefined;

    return (
      <li key={n.code}>
        <div
          className={`flex items-center gap-1.5 py-2.5 pr-1 border-b border-slate-100 ${
            depth === 0 ? 'font-extrabold' : ''
          }`}
          style={{ paddingLeft: `${depth * 20}px` }}
        >
          {hasChildren ? (
            <button
              type="button"
              onClick={() => toggle(n.code)}
              className="p-1.5 rounded-lg text-slate-500 bg-slate-100 active:scale-90 transition shrink-0"
              aria-label={isOpen ? 'طي' : 'توسيع'}
            >
              {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          ) : (
            <span className="w-7 shrink-0" />
          )}
          {Icon && <Icon className="w-4 h-4 text-emerald-700 shrink-0" />}
          <div className="min-w-0 flex-1">
            <p className="text-sm text-slate-800 leading-snug">
              <span className="font-mono text-xs text-slate-400 mr-1.5" dir="ltr">{n.code}</span>
              {n.name}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 mt-1">
              {kindBadge(n.account_kind)}
              {natureBadge(n.nature)}
            </div>
          </div>
          {!locked.has(n.code) && canDeleteAccount(accounts, n.code) ? (
            <button
              type="button"
              onClick={() => remove(n.code)}
              className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 shrink-0 transition"
              aria-label="حذف الحساب"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          ) : (
            <span
              className="p-2 text-slate-300 shrink-0 cursor-not-allowed"
              title="لا يمكن حذف حساب له حسابات فرعية"
            >
              <Trash2 className="w-4 h-4" />
            </span>
          )}
        </div>
        {hasChildren && isOpen && <ul>{n.children.map((c) => renderNode(c, depth + 1))}</ul>}
      </li>
    );
  };

  return (
    <div className="space-y-4">
      <button type="button" onClick={openAdd} className="btn-primary flex items-center justify-center gap-2">
        <Plus className="w-5 h-5" /> إضافة حساب جديد
      </button>

      <div className="relative">
        <Search className="absolute top-1/2 -translate-y-1/2 right-3.5 w-4 h-4 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="بحث بالاسم أو الرمز…"
          className="field-input pr-10"
        />
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 bg-slate-50 border-b border-slate-200">
          <FolderTree className="w-4 h-4 text-slate-500" />
          <h3 className="font-bold text-slate-700 text-sm">دليل الحسابات</h3>
          <span className="text-xs text-slate-400 mr-auto">{accounts.length} حساب</span>
        </div>
        <ul className="p-2">{tree.filter(matches).map((n) => renderNode(n, 0))}</ul>
      </div>

      {/* نافذة إضافة حساب */}
      {showForm && (
        <div className="fixed inset-0 z-40 flex items-end justify-center">
          <button
            type="button"
            aria-label="إغلاق"
            onClick={() => setShowForm(false)}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          />
          <div className="relative w-full max-w-md bg-white rounded-t-3xl p-5 pb-8 space-y-4 shadow-2xl animate-[slideUp_.25s_ease-out]">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-800">إضافة حساب جديد</h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="p-2 rounded-full bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold px-3 py-2.5">
                <XCircle className="w-4 h-4 shrink-0" /> {error}
              </div>
            )}

            <div>
              <label className="field-label" htmlFor="acc-parent">الحساب الأب (تجميعي فقط)</label>
              <select
                id="acc-parent"
                value={form.parent_code}
                onChange={(e) => onParentChange(e.target.value)}
                className="field-input"
              >
                {parents.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="field-label" htmlFor="acc-code">الرمز</label>
                <input
                  id="acc-code"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className="field-input"
                  dir="ltr"
                />
                <p className="text-[11px] text-slate-400 mt-1">اقتراح تلقائي قابل للتعديل</p>
              </div>
              <div>
                <label className="field-label" htmlFor="acc-name">اسم الحساب</label>
                <input
                  id="acc-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="مثال: صندوق فرعي"
                  className="field-input"
                />
              </div>
            </div>

            <div>
              <span className="field-label">نوع الحساب</span>
              <div className="grid grid-cols-2 gap-2">
                {(['فرعي', 'تجميعي'] as AccountKind[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setForm({ ...form, account_kind: k })}
                    className={`min-h-11 rounded-xl text-sm font-bold border transition ${
                      form.account_kind === k
                        ? 'bg-emerald-600 border-emerald-600 text-white shadow'
                        : 'bg-white border-slate-300 text-slate-600'
                    }`}
                  >
                    {k}
                    <span className="block text-[10px] font-normal opacity-80">
                      {k === 'فرعي' ? 'يقبل الترحيل' : 'لا يقبل الترحيل'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="field-label !mb-0">طبيعة الحساب</span>
                <button
                  type="button"
                  onClick={toggleManualNature}
                  className={`flex items-center gap-1 text-[11px] font-bold rounded-full px-2.5 py-1 border transition ${
                    manualNature
                      ? 'bg-amber-100 text-amber-700 border-amber-300'
                      : 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}
                >
                  <Pencil className="w-3 h-3" />
                  {manualNature ? 'تعديل يدوي: مفعّل' : 'تعديل يدوي'}
                </button>
              </div>
              {manualNature ? (
                <div className="grid grid-cols-2 gap-2">
                  {(['مدين', 'دائن'] as AccountNature[]).map((nt) => (
                    <button
                      key={nt}
                      type="button"
                      onClick={() => setForm({ ...form, nature: nt })}
                      className={`min-h-11 rounded-xl text-sm font-bold border transition ${
                        form.nature === nt
                          ? 'bg-slate-800 border-slate-800 text-white shadow'
                          : 'bg-white border-slate-300 text-slate-600'
                      }`}
                    >
                      {nt}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <div className="flex-1 min-h-11 rounded-xl border border-slate-200 bg-slate-50 flex items-center px-4 text-sm font-bold text-slate-700">
                    <Lock className="w-3.5 h-3.5 text-slate-400 ml-2" />
                    {form.nature}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold rounded-full px-2 py-1 bg-sky-50 text-sky-700 border border-sky-200 shrink-0">
                    <Wand2 className="w-3 h-3" /> تلقائي حسب الحساب الأب
                  </span>
                </div>
              )}
            </div>

            <button type="button" onClick={submit} className="btn-primary">
              حفظ الحساب
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
