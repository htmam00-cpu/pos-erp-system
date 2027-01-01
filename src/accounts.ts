import { Account, AccountKind, AccountNature } from '@/types';

const SEED_ACCOUNTS: Account[] = [
  { code: '1', name: 'الأصول', parent_code: null, account_kind: 'تجميعي', nature: 'مدين' },
  { code: '11', name: 'الأصول المتداولة', parent_code: '1', account_kind: 'تجميعي', nature: 'مدين' },
  { code: '111', name: 'الصندوق', parent_code: '11', account_kind: 'فرعي', nature: 'مدين' },
  { code: '112', name: 'المستودعات', parent_code: '11', account_kind: 'تجميعي', nature: 'مدين' },
  { code: '113', name: 'الزبائن', parent_code: '11', account_kind: 'تجميعي', nature: 'مدين' },
  { code: '12', name: 'الأصول غير المتداولة', parent_code: '1', account_kind: 'تجميعي', nature: 'مدين' },
  { code: '121', name: 'التجهيزات والمعدات', parent_code: '12', account_kind: 'فرعي', nature: 'مدين' },
  { code: '2', name: 'الخصوم', parent_code: null, account_kind: 'تجميعي', nature: 'دائن' },
  { code: '21', name: 'الخصوم المتداولة', parent_code: '2', account_kind: 'تجميعي', nature: 'دائن' },
  { code: '211', name: 'الموردون', parent_code: '21', account_kind: 'تجميعي', nature: 'دائن' },
  { code: '22', name: 'الخصوم غير المتداولة', parent_code: '2', account_kind: 'تجميعي', nature: 'دائن' },
  { code: '3', name: 'حقوق الملكية', parent_code: null, account_kind: 'تجميعي', nature: 'دائن' },
  { code: '31', name: 'رأس المال', parent_code: '3', account_kind: 'فرعي', nature: 'دائن' },
  { code: '32', name: 'الأرباح المحتجزة', parent_code: '3', account_kind: 'فرعي', nature: 'دائن' },
  { code: '33', name: 'المسحوبات الشخصية', parent_code: '3', account_kind: 'فرعي', nature: 'مدين' },
  { code: '4', name: 'الإيرادات', parent_code: null, account_kind: 'تجميعي', nature: 'دائن' },
  { code: '41', name: 'إيراد المبيعات', parent_code: '4', account_kind: 'فرعي', nature: 'دائن' },
  { code: '42', name: 'إيرادات أخرى', parent_code: '4', account_kind: 'فرعي', nature: 'دائن' },
  { code: '5', name: 'المصاريف', parent_code: null, account_kind: 'تجميعي', nature: 'مدين' },
  { code: '51', name: 'كلفة المبيعات', parent_code: '5', account_kind: 'فرعي', nature: 'مدين' },
  { code: '52', name: 'مصاريف تشغيلية', parent_code: '5', account_kind: 'تجميعي', nature: 'مدين' },
  { code: '521', name: 'كهرباء', parent_code: '52', account_kind: 'فرعي', nature: 'مدين' },
  { code: '522', name: 'نقل', parent_code: '52', account_kind: 'فرعي', nature: 'مدين' },
  { code: '523', name: 'إيجار', parent_code: '52', account_kind: 'فرعي', nature: 'مدين' },
  { code: '53', name: 'خسائر التلف', parent_code: '5', account_kind: 'فرعي', nature: 'مدين' },
];

const KEY = 'pos_accounts';

function load(): Account[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return SEED_ACCOUNTS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return SEED_ACCOUNTS;
    return parsed as Account[];
  } catch {
    return SEED_ACCOUNTS;
  }
}

function save(accounts: Account[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(accounts));
  } catch {
    // تجاهل
  }
}

export const accountStorage = {
  load,
  save,
};

/** هل يسمح بترحيل قيد على هذا الحساب؟ الفرعي فقط */
export const isPostableAccount = (account: Account | undefined): boolean =>
  !!account && account.account_kind === 'فرعي';

/** الحسابات التجميعية فقط (تصلح كأب) */
export const parentCandidates = (accounts: Account[]): Account[] =>
  accounts.filter((a) => a.account_kind === 'تجميعي');

/** ترتيب الرموز كأرقام حتى يظهر 2 قبل 11 */
export const byCode = (a: Account, b: Account): number =>
  a.code.split('.').length - b.code.split('.').length ||
  a.code.localeCompare(b.code, undefined, { numeric: true });

export interface AccountNode extends Account {
  children: AccountNode[];
  level: number;
}

export function buildTree(accounts: Account[]): AccountNode[] {
  const nodes = new Map<string, AccountNode>();
  for (const a of accounts) nodes.set(a.code, { ...a, children: [], level: 0 });
  const roots: AccountNode[] = [];
  for (const node of nodes.values()) {
    const parent = node.parent_code ? nodes.get(node.parent_code) : undefined;
    if (parent && node.code !== node.parent_code) {
      node.level = parent.level + 1;
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }
  const sortRec = (list: AccountNode[]) => {
    list.sort((x, y) => byCode(x, y));
    list.forEach((n) => sortRec(n.children));
  };
  sortRec(roots);
  return roots;
}

/** اقتراح رمز فرعي جديد تحت أب تجميعي */
export function suggestChildCode(accounts: Account[], parentCode: string): string {
  const children = accounts.filter((a) => a.parent_code === parentCode);
  const prefix = parentCode;
  let max = 0;
  for (const c of children) {
    const suffix = c.code.slice(prefix.length);
    const n = parseInt(suffix, 10);
    if (!Number.isNaN(n) && n > max) max = n;
  }
  return `${prefix}${max + 1}`;
}

export interface NewAccountInput {
  code: string;
  name: string;
  parent_code: string | null;
  account_kind: AccountKind;
  nature: AccountNature;
}

export function validateAccount(
  accounts: Account[],
  { code, name, parent_code, account_kind }: NewAccountInput
): string | null {
  if (!code.trim()) return 'الرمز مطلوب';
  if (!name.trim()) return 'اسم الحساب مطلوب';
  if (accounts.some((a) => a.code === code.trim())) return 'الرمز مستخدم مسبقاً';
  if (!parent_code) return 'يجب اختيار حساب أب تجميعي';
  const parent = accounts.find((a) => a.code === parent_code);
  if (!parent) return 'الحساب الأب غير موجود';
  if (parent.account_kind !== 'تجميعي') return 'الحساب الأب يجب أن يكون تجميعياً';
  if (account_kind === 'تجميعي' && !code.startsWith(parent.code)) return 'رمز الحساب التجميعي يجب أن يبدأ برمز الأب';
  return null;
}

/** منع حذف حساب له أبناء */
export function canDeleteAccount(accounts: Account[], code: string): boolean {
  return !accounts.some((a) => a.parent_code === code);
}
