import { useEffect, useState } from 'react';
import {
  Coffee,
  Home,
  FolderTree,
  BarChart3,
  MonitorPlay,
  Settings,
  FileText,
  Store,
} from 'lucide-react';
import { Account, Item, Sale, Expense, Tab, Invoice, InvoiceLine, Purchase, Voucher } from '@/types';
import { storage, todayISO, formatDateAr } from '@/data';
import { accountStorage } from '@/accounts';
import RecordScreen from '@/components/RecordScreen';
import ItemsScreen from '@/components/ItemsScreen';
import ReportsScreen from '@/components/ReportsScreen';
import AccountsScreen from '@/components/AccountsScreen';
import VoucherScreen, { VOUCHERS } from '@/components/VoucherScreen';
import CardsScreen, { CARD_KINDS, isCardKind } from '@/components/CardsScreen';
import { suggestChildCode } from '@/accounts';
import DashboardScreen from '@/components/DashboardScreen';
import OperationsScreen from '@/components/OperationsScreen';

const TABS: { id: Tab; label: string; icon: typeof Coffee }[] = [
  { id: 'home', label: 'الرئيسية', icon: Home },
  { id: 'pos', label: 'POS', icon: MonitorPlay },
  { id: 'ops', label: 'العمليات', icon: Coffee },
  { id: 'reports', label: 'التقارير', icon: BarChart3 },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [items, setItems] = useState<Item[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);

  const [openPurchase, setOpenPurchase] = useState(false);
  const [purchases, setPurchases] = useState<Purchase[]>(() => storage.loadPurchases());

  const addAccounts = (added: Account[]) => {
    setAccounts((prev) => {
      const next = [...prev, ...added.filter((a) => !prev.some((p) => p.code === a.code))];
      accountStorage.save(next);
      return next;
    });
  };

  const addPurchases = (added: Purchase[]) => {
    setPurchases((prev) => {
      const next = [...added.filter((a) => !prev.some((p) => p.invoice_no === a.invoice_no)), ...prev];
      storage.savePurchases(next);
      return next;
    });
  };

  const [vouchers, setVouchers] = useState<Voucher[]>(() => storage.loadVouchers());
  const addVouchers = (added: Voucher[]) => {
    setVouchers((prev) => {
      const next = [...added.filter((a) => !prev.some((v) => v.no === a.no)), ...prev];
      storage.saveVouchers(next);
      return next;
    });
  };
  const isVoucher = (t: string): t is keyof typeof VOUCHERS => t in VOUCHERS;

  const addCard = (parent: string, name: string) =>
    addAccounts([{
      code: suggestChildCode(accounts, parent),
      name,
      parent_code: parent,
      account_kind: 'فرعي',
      nature: parent === CARD_KINDS.suppliers.parent ? 'دائن' : 'مدين',
    }]);

  // تعديل الاسم يحدّث الحساب وأسماءه المحفوظة في فواتير الشراء
  const renameCard = (code: string, name: string) => {
    const old = accounts.find((a) => a.code === code);
    if (!old) return;
    setAccounts((prev) => {
      const next = prev.map((a) => (a.code === code ? { ...a, name } : a));
      accountStorage.save(next);
      return next;
    });
    setPurchases((prev) => {
      const next = prev.map((p) => ({
        ...p,
        supplier_name: p.supplier_code === code ? name : p.supplier_name,
        warehouse: old.parent_code === CARD_KINDS.warehouses.parent && p.warehouse === old.name ? name : p.warehouse,
      }));
      storage.savePurchases(next);
      return next;
    });
  };

  // المستودع الرئيسي يُنشأ مرة واحدة إذا لم يوجد أي مستودع
  useEffect(() => {
    const parent = CARD_KINDS.warehouses.parent;
    if (accounts.length && !accounts.some((a) => a.parent_code === parent))
      addCard(parent, 'المستودع الرئيسي');
  }, [accounts]);

  // حسابات لا يجوز حذفها: الآباء، الصندوق، البطاقات، وكل حساب عليه حركة
  const parents = Object.values(CARD_KINDS).map((k) => k.parent);
  const lockedCodes = new Set([
    '111',
    ...parents,
    ...accounts.filter((a) => parents.includes(a.parent_code ?? '')).map((a) => a.code),
    ...[...purchases, ...vouchers].flatMap((p) => p.journal.map((j) => j.account_code)),
  ]);

  // ترحيل الشراء: نحدّث "آخر سعر شراء" فقط، دون التكلفة القديمة أو سعر البيع
  const postPurchase = (p: Purchase) => {
    addPurchases([p]);
    setItems((prev) => {
      const next = prev.map((i) => {
        const line = p.lines.find((l) => l.item_code === i.item_code);
        return line ? { ...i, last_purchase_price: line.price } : i;
      });
      storage.saveItems(next);
      return next;
    });
  };

  useEffect(() => {
    setItems(storage.loadItems());
    setSales(storage.loadSales());
    setExpenses(storage.loadExpenses());
    setInvoices(storage.loadInvoices());
    setAccounts(accountStorage.load());
  }, []);

  const saveItem = (item: Item) => {
    setItems((prev) => {
      const exists = prev.some((i) => i.item_code === item.item_code);
      const next = exists
        ? prev.map((i) => (i.item_code === item.item_code ? { ...i, ...item } : i))
        : [item, ...prev];
      storage.saveItems(next);
      return next;
    });
  };

  const saveSale = (s: Omit<Sale, 'sale_id'>) => {
    setSales((prev) => {
      const next = [{ ...s, sale_id: storage.newId() }, ...prev];
      storage.saveSales(next);
      return next;
    });
  };

  const saveExpense = (e: Omit<Expense, 'expense_id'>) => {
    setExpenses((prev) => {
      const next = [{ ...e, expense_id: storage.newId() }, ...prev];
      storage.saveExpenses(next);
      return next;
    });
  };

  const closeInvoice = (inv: Invoice, lines: InvoiceLine[]) => {
    setInvoices((prev) => {
      const next = [inv, ...prev];
      storage.saveInvoices(next);
      return next;
    });
    // كل بند في الفاتورة يُسجل كمبيعة لغرض التقارير
    for (const l of lines) {
      saveSale({
        sale_date: inv.invoice_date,
        item_code: l.item_code,
        qty: l.qty,
        unit_cost: l.unit_cost,
        sale_price: l.sale_price,
      });
    }
  };

  const clearInvoices = () => {
    setInvoices([]);
    storage.saveInvoices([]);
  };

  const importInvoices = (imported: Invoice[]) => {
    setInvoices((prev) => {
      const merged = [...imported, ...prev].filter(
        (v, i, arr) => arr.findIndex((x) => x.invoice_no === v.invoice_no) === i
      );
      storage.saveInvoices(merged);
      return merged;
    });
  };

  return (
    <div className="min-h-screen max-w-md mx-auto flex flex-col bg-slate-100 sm:max-w-3xl" dir="rtl">
      {/* الشريط العلوي المختصر */}
      <header className="sticky top-0 z-30 bg-gradient-to-l from-emerald-700 to-teal-700 text-white shadow-md">
        <div className="px-4 py-2.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-extrabold text-base leading-tight truncate">مبيعات ومصاريف</h1>
            <p className="text-[11px] text-white/70 truncate">{formatDateAr(todayISO())}</p>
          </div>
          <span className="text-[11px] font-bold bg-white/20 rounded-full px-2.5 py-1 shrink-0">SY</span>
          <button
            type="button"
            onClick={() => setTab('reports')}
            className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0 active:scale-90 transition"
            aria-label="التقارير"
          >
            <FileText className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setTab('home')}
            className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0 active:scale-90 transition"
            aria-label="الإعدادات"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* المحتوى */}
      <main className="flex-1 px-4 pt-4 pb-24">
        {tab === 'home' && (
          <DashboardScreen items={items} accounts={accounts}  onNavigate={setTab}
            onPurchase={() => { setOpenPurchase(true); setTab('ops'); }} />
        )}
        {tab === 'pos' && (
          <RecordScreen
            items={items}
            sales={sales}
            expenses={expenses}
            invoices={invoices}
            onSaveSale={saveSale}
            onSaveExpense={saveExpense}
            onCloseInvoice={closeInvoice}
          />
        )}
        {tab === 'ops' && <OperationsScreen
            vouchers={vouchers}
            onOpen={setTab}
            openPurchase={openPurchase}
            onPurchaseOpened={() => setOpenPurchase(false)}
            items={items}
            accounts={accounts}
            purchases={purchases}
            onAddAccounts={addAccounts}
            onPost={postPurchase}
          />}
        {isVoucher(tab) && (
          <VoucherScreen key={tab} type={tab} items={items} accounts={accounts} purchases={purchases}
            vouchers={vouchers} onAddAccounts={addAccounts} onSave={(v) => addVouchers([v])} />
        )}
        {isCardKind(tab) && (
          <CardsScreen key={tab} kind={tab} accounts={accounts} onAdd={addCard} onRename={renameCard} />
        )}
        {tab === 'items' && <ItemsScreen items={items} onSave={saveItem} />}
        {tab === 'accounts' && <AccountsScreen accounts={accounts} setAccounts={setAccounts} locked={lockedCodes} />}
        {tab === 'reports' && (
          <ReportsScreen
            items={items}
            sales={sales}
            expenses={expenses}
            invoices={invoices}
            onClearInvoices={clearInvoices}
            onImport={importInvoices}
            accounts={accounts}
            purchases={purchases}
            vouchers={vouchers}
            onImportVouchers={addVouchers}
            onImportPurchases={(p, acc) => { addPurchases(p); addAccounts(acc); }}
          />
        )}
      </main>

      {/* شريط التنقل السفلي */}
      <nav className="fixed bottom-0 inset-x-0 z-30 mx-auto max-w-md sm:max-w-3xl bg-white/95 backdrop-blur border-t border-slate-200 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
        <div className="flex">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id || (id === 'home' && (tab === 'items' || tab === 'accounts' || isCardKind(tab)));
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`relative flex-1 flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-bold transition ${
                  active ? 'text-emerald-700' : 'text-slate-400'
                }`}
              >
                <span
                  className={`absolute top-0 w-12 h-1 rounded-full transition-opacity ${
                    active ? 'bg-emerald-600 opacity-100' : 'opacity-0'
                  }`}
                />
                <Icon className="w-5 h-5" />
                {label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
