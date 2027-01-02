import { useState } from 'react';
import {
  FolderTree,
  Warehouse,
  Package,
  Truck,
  Users,
  ShoppingCart,
  Receipt,
  ArrowLeftRight,
  PackageX,
  Undo2,
  BarChart3,
  TrendingUp,
  ClipboardList,
  Layers,
  DatabaseBackup,
  MonitorPlay,
} from 'lucide-react';
import { Account, Item, Tab } from '@/types';

interface Props {
  items: Item[];
  accounts: Account[];
  onNavigate: (tab: Tab) => void;
  onPurchase: () => void;
}

interface CardDef {
  label: string;
  sub: string;
  icon: typeof Package;
  tab?: Tab;
  count?: number;
  action?: () => void;
}

export default function DashboardScreen({ items, accounts, onNavigate, onPurchase }: Props) {
  const [toast, setToast] = useState<string | null>(null);

  const soon = (msg = 'هذه الميزة قادمة قريباً') => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1800);
  };

  const groups: { title: string; accent: string; cards: CardDef[] }[] = [
    {
      title: 'المحاسبة',
      accent: 'border-r-emerald-600',
      cards: [
        { label: 'شجرة الحسابات', sub: 'دليل الحسابات', icon: FolderTree, tab: 'accounts', count: accounts.length },
      ],
    },
    {
      title: 'المستودعات والبطاقات',
      accent: 'border-r-sky-600',
      cards: [
        { label: 'المستودعات', sub: 'رئيسي / فرعي', icon: Warehouse, tab: 'warehouses' },
        { label: 'المواد والأسعار', sub: 'إدارة المواد', icon: Package, tab: 'items', count: items.length },
        { label: 'الموردون', sub: 'بطاقات الموردين', icon: Truck, tab: 'suppliers' },
        { label: 'الزبائن', sub: 'بطاقات الزبائن', icon: Users, tab: 'customers' },
      ],
    },
    {
      title: 'العمليات',
      accent: 'border-r-amber-600',
      cards: [
        { label: 'فاتورة مبيعات', sub: 'نقطة البيع', icon: ShoppingCart, tab: 'pos' },
        { label: 'فاتورة مشتريات', sub: 'تسجيل مشتريات', icon: Receipt, action: onPurchase },
        { label: 'سند مناقلة', tab: 'transfer', sub: 'بين المستودعات', icon: ArrowLeftRight },
        { label: 'سند تلف', tab: 'damage', sub: 'تسجيل التالف', icon: PackageX },
        { label: 'مرتجع مبيعات', tab: 'sales_return', sub: 'مرتجعات الزبائن', icon: Undo2 },
        { label: 'مرتجع مشتريات', tab: 'purchase_return', sub: 'مرتجعات الموردين', icon: Undo2 },
      ],
    },
    {
      title: 'التقارير',
      accent: 'border-r-teal-600',
      cards: [
        { label: 'المبيعات التفصيلية', sub: 'سجل الحركات', icon: BarChart3, tab: 'reports' },
        { label: 'الأرباح والخسائر', sub: 'قائمة الدخل', icon: TrendingUp, tab: 'reports' },
        { label: 'تقارير الجرد', sub: 'أرصدة المستودعات', icon: ClipboardList },
      ],
    },
    {
      title: 'الإعدادات',
      accent: 'border-r-slate-500',
      cards: [
        { label: 'إدارة المجموعات', sub: 'المستخدمون والصلاحيات', icon: Layers },
        { label: 'النسخ الاحتياطي', sub: 'حفظ واستعادة البيانات', icon: DatabaseBackup },
      ],
    },
  ];

  const handleCard = (c: CardDef) => {
    if (c.action) c.action();
    else if (c.tab) onNavigate(c.tab);
    else soon();
  };

  return (
    <div className="space-y-5">
      {/* زر نقطة البيع البارز */}
      <button
        type="button"
        onClick={() => onNavigate('pos')}
        className="w-full min-h-14 rounded-2xl bg-gradient-to-l from-emerald-600 to-teal-600 text-white font-extrabold text-lg shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2.5 active:scale-[0.99] transition"
      >
        <MonitorPlay className="w-6 h-6" />
        نقطة البيع (POS)
        <span className="text-xs font-normal bg-white/20 rounded-full px-2.5 py-1">فتح فوري</span>
      </button>

      {/* مجموعات البطاقات */}
      {groups.map((g) => (
        <section key={g.title}>
          <h2 className={`font-bold text-slate-700 text-sm mb-2 pr-3 border-r-4 ${g.accent}`}>
            {g.title}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {g.cards.map((c) => {
              const Icon = c.icon;
              const active = !!(c.tab || c.action);
              return (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => handleCard(c)}
                  className={`card p-3.5 text-right flex flex-col gap-2 min-h-24 transition ${
                    active
                      ? 'hover:border-emerald-400 hover:shadow-md active:scale-[0.98]'
                      : 'opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    {typeof c.count === 'number' ? (
                      <span className="text-[11px] font-bold text-slate-400 bg-slate-100 rounded-full px-2 py-0.5">
                        {c.count}
                      </span>
                    ) : (
                      !active && (
                        <span className="text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
                          قريباً
                        </span>
                      )
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 text-sm leading-tight">{c.label}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{c.sub}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {toast && (
        <div className="fixed bottom-24 inset-x-0 flex justify-center z-50 pointer-events-none">
          <div className="bg-slate-900 text-white text-sm font-semibold rounded-full px-4 py-2.5 shadow-xl">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
