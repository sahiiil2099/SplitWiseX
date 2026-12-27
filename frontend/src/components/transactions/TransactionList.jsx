import { ArrowDownLeft, ArrowUpRight, Pencil, Trash2, Receipt } from 'lucide-react';
import { formatPaise } from '../../utils/money';
import { formatDate } from '../../utils/date';
import EmptyState from '../ui/EmptyState';

export default function TransactionList({ transactions, onEdit, onDelete, compact = false }) {
  if (!transactions || transactions.length === 0) {
    return (
      <EmptyState
        icon={Receipt}
        title="No transactions yet"
        description="Add your first income or expense to see it here."
      />
    );
  }

  return (
    <div className="divide-y divide-border">
      {transactions.map((t) => (
        <div key={t.id} className="flex items-center justify-between gap-3 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                t.type === 'INCOME' ? 'bg-accent-soft text-accent' : 'bg-danger-soft text-danger'
              }`}
            >
              {t.type === 'INCOME' ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">
                {t.note || t.category?.name || (t.type === 'INCOME' ? 'Income' : 'Expense')}
              </p>
              <p className="text-xs text-ink-soft">
                {formatDate(t.date)}
                {t.category?.name && t.note ? ` · ${t.category.name}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`text-sm font-medium ${t.type === 'INCOME' ? 'text-accent' : 'text-ink'}`}
            >
              {t.type === 'INCOME' ? '+' : '-'}
              {formatPaise(t.amount)}
            </span>
            {!compact && (
              <div className="flex gap-1">
                <button
                  onClick={() => onEdit(t)}
                  aria-label="Edit transaction"
                  className="rounded-lg p-1.5 text-ink-soft hover:bg-bg hover:text-ink"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => onDelete(t)}
                  aria-label="Delete transaction"
                  className="rounded-lg p-1.5 text-ink-soft hover:bg-danger-soft hover:text-danger"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
