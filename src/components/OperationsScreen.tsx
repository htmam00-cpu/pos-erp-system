import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  PackageX,
  Undo2,
  Receipt,
  ShoppingCart,
  ClipboardList,
  Check,
} from 'lucide-react';
import { todayISO } from '@/data';
import { Account, Item, Purchase, Tab, Voucher } from '@/types';
import { balances, unitOf } from '@/stock';
import PurchaseInvoice from './PurchaseInvoice';

type OpKind = 'purchase' | 'transfer' | 'damage' | 'salesReturn' | 'purchaseReturn' | 'stock';

interface OpDef {
  id: OpKind;
  label: string;
  icon: typeof Receipt;
  desc: string;
  color: string;
}

const OPS: OpDef[] = [
  { id: 'purchase', label: 'فاتورة مشتريات', icon: Receipt, desc: 'تسجيل فاتورة شراء جديدة من مورد', color: 'text-sky-700 bg-sky-50 border-sky-200' },
  { id: 'transfer', label: 'سند مناقلة', icon: ArrowLeftRight, desc: 'مناقلة مواد بين المستودعات', color: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
  { id: 'damage', label: 'سند تلف', icon: PackageX, desc: 'تسجيل المواد التالفة أو المنتهية', color: 'text-rose-700 bg-rose-50 border-rose-200' },
  { id: 'salesReturn', label: 'مرتجع مبيعات', icon: Undo2, desc: 'استرجاع مبيعات من الزبائن', color: 'text-amber-700 bg-amber-50 border-amber-200' },
  { id: 'purchaseReturn', label: 'مرتجع مشتريات', icon: Undo2, desc: 'إرجاع مشتريات إلى الموردين', color: 'text-teal-700 bg-teal-50 border-teal-200' },
  { id: 'stock', label: 'تقرير الجرد', icon: ClipboardList, desc: 'أرصدة المواد في المستودعات', color: 'text-slate-700 bg-slate-50 border-slate-200' },
];

interface Props {
  items: Item[];
  accounts: Account[];
  purchases: Purchase[];
  onAddAccounts: (a: Account[]) => void;
  onPost: (p: Purchase) => void;
  vouchers: Voucher[];
  onOpen: (t: Tab) => void;
  openPurchase: boolean;
  onPurchaseOpened: () => void;
}

export default function OperationsScreen(props: Props) {
  const [activeOp, setActiveOp] = useState<OpKind | null>(props.openPurchase ? 'purchase' : null);
  // نصفّر الطلب القادم من الرئيسية حتى لا يُعاد الفتح لاحقاً
  useEffect(() => {
    if (props.openPurchase) props.onPurchaseOpened();
  }, [props]);
  const [done, setDone] = useState(false);

  const op = OPS.find((o) => o.id === activeOp);

  const close = () => {
    setActiveOp(null);
    setDone(false);
  };

  const submit = () => {
    setDone(true);
    window.setTimeout(close, 1200);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
        <h2 className="font-extrabold text-slate-800">العمليات</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          اختر العملية المطلوبة — اليوم {new Date().toLocaleDateString('ar')}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {OPS.map((o) => {
          const Icon = o.icon;
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => {
                if (o.id === 'transfer' || o.id === 'damage') props.onOpen(o.id);
                else if (o.id === 'salesReturn') props.onOpen('sales_return');
                else if (o.id === 'purchaseReturn') props.onOpen('purchase_return');
                else setActiveOp(o.id);
              }}
              className={`card p-4 text-right flex flex-col gap-2 min-h-28 active:scale-[0.98] transition hover:shadow-md`}
            >
              <span className={`w-9 h-9 rounded-lg border flex items-center justify-center ${o.color}`}>
                <Icon className="w-5 h-5" />
              </span>
              <p className="font-bold text-slate-800 text-sm">{o.label}</p>
              <p className="text-[11px] text-slate-400 leading-snug">{o.desc}</p>
            </button>
          );
        })}
      </div>

      {op && (
        <div className="fixed inset-0 z-40 flex items-end justify-center">
          <button
            type="button"
            aria-label="إغلاق"
            onClick={close}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          />
          <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl p-5 pb-8 space-y-4 shadow-2xl animate-[slideUp_.25s_ease-out]">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-800">{op.label}</h3>
              <button type="button" onClick={close} className="p-2 rounded-full bg-slate-100 text-slate-500">
                <span className="text-xl leading-none">&times;</span>
              </button>
            </div>
            {done ? (
              <div className="py-8 flex flex-col items-center gap-3 text-emerald-600">
                <Check className="w-12 h-12" />
                <p className="font-bold">تم تسجيل العملية بنجاح</p>
              </div>
            ) : activeOp === 'purchase' ? (
              <PurchaseInvoice {...props} onPost={(p) => { props.onPost(p); submit(); }} />
            ) : activeOp === 'stock' ? (
              <div className="space-y-2">
                <p className="text-xs text-amber-700">الرصيد من المشتريات والسندات، ومبيعات نقطة البيع لا تُطرح بعد.</p>
                {[...balances(props.accounts, props.purchases, props.vouchers)].map(([key, b]) => {
                  const [wh, code] = key.split('|');
                  const it = props.items.find((x) => x.item_code === code);
                  return (
                    <p key={key} className="rounded-xl border border-slate-200 p-3 text-sm flex justify-between">
                      <span>{it?.item_name ?? code} — {props.accounts.find((a) => a.code === wh)?.name ?? wh}</span>
                      <b>{b.qty} {unitOf(it)}</b>
                    </p>
                  );
                })}
              </div>
            ) : (
              <>
                <div>
                  <label className="field-label" htmlFor="op-date">التاريخ</label>
                  <input id="op-date" type="date" defaultValue={todayISO()} className="field-input" />
                </div>
                <div>
                  <label className="field-label" htmlFor="op-amount">المبلغ (SY)</label>
                  <input id="op-amount" type="number" inputMode="decimal" min="0" step="any" placeholder="0.00" className="field-input" />
                </div>
                <div>
                  <label className="field-label" htmlFor="op-note">ملاحظات</label>
                  <textarea id="op-note" rows={2} placeholder="وصف اختياري للعملية" className="field-input resize-none" />
                </div>
                <button type="button" onClick={submit} className="btn-primary">
                  حفظ
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
