import { Account, Item, Purchase, Voucher } from '@/types';

export interface Bal { qty: number; value: number; }
export const avgCost = (b?: Bal) => (b && b.qty > 0 ? Math.max(0, Math.round((b.value / b.qty) * 100) / 100) : 0);

// رصيد كل مادة في كل مستودع (المفتاح: رقم حساب المستودع|رمز المادة) بمتوسط مرجح
export function balances(accounts: Account[], purchases: Purchase[], vouchers: Voucher[]) {
  const map = new Map<string, Bal>();
  const move = (wh: string, item: string, qty: number, cost: number) => {
    const b = map.get(`${wh}|${item}`) ?? { qty: 0, value: 0 };
    map.set(`${wh}|${item}`, { qty: b.qty + qty, value: b.value + qty * cost });
  };
  const codeOf = (name: string) => accounts.find((a) => a.parent_code === '112' && a.name === name)?.code ?? name;
  const events = [
    ...purchases.map((p) => ({ at: `${p.invoice_date} ${p.invoice_time}`, run: () => p.lines.forEach((l) => move(codeOf(p.warehouse), l.item_code, l.qty, l.price)) })),
    ...vouchers.map((v) => ({
      at: `${v.date} ${v.time}`,
      run: () => v.lines.forEach((l) => {
        if (v.type === 'sales_return') return move(v.warehouse_code, l.item_code, l.qty, l.cost);
        move(v.warehouse_code, l.item_code, -l.qty, l.price);
        if (v.type === 'transfer') move(v.to_code!, l.item_code, l.qty, l.price);
      }),
    })),
  ];
  events.sort((a, b) => a.at.localeCompare(b.at)).forEach((e) => e.run());
  return map;
}
export const unitOf = (i?: Item) => i?.unit || 'قطعة';
