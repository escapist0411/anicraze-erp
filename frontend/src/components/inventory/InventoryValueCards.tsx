import type { InventoryValuation } from '@/types/inventory';
import { formatCurrency } from '@/lib/format';

export function InventoryValueCards({ value }: { value: Pick<InventoryValuation, 'total_units' | 'cost_value' | 'selling_value'> }) {
  return <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Current-price inventory valuation">
    {[
      ['Total Units', value.total_units.toLocaleString('en-IN')],
      ['Inventory Cost Value', formatCurrency(value.cost_value)],
      ['Inventory Selling Value', formatCurrency(value.selling_value)],
    ].map(([label, amount]) => <article key={label} className="min-w-0 rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 break-words text-xl font-semibold tabular-nums">{amount}</p></article>)}
  </div>;
}
