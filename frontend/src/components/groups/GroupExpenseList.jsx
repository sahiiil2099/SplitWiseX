import { Receipt, Trash2 } from 'lucide-react';
import { formatPaise } from '../../utils/money';
import { formatDate } from '../../utils/date';
import EmptyState from '../ui/EmptyState';

export default function GroupExpenseList({ expenses, currentUserId, onDelete }) {
  if (!expenses || expenses.length === 0) {
    return (
      <EmptyState
        icon={Receipt}
        title="No expenses yet"
        description="Add a shared expense to start splitting costs."
      />
    );
  }

  return (
    <div className="divide-y divide-border">
      {expenses.map((e) => {
        const myShare = e.splits.find((s) => s.userId === currentUserId);
        const canDelete = e.paidBy === currentUserId;
        return (
          <div key={e.id} className="py-3.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-ink">{e.description}</p>
                <p className="text-xs text-ink-soft">
                  {formatDate(e.date)} · paid by {e.payer.id === currentUserId ? 'you' : e.payer.name}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-ink">{formatPaise(e.amount)}</span>
                {canDelete && (
                  <button
                    onClick={() => onDelete(e)}
                    aria-label="Delete expense"
                    className="rounded-lg p-1.5 text-ink-soft hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
            {myShare && (
              <p className="mt-1 text-xs text-ink-soft">Your share: {formatPaise(myShare.amount)}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
