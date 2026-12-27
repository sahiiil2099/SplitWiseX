import { Scale, Check } from 'lucide-react';
import Avatar from '../ui/Avatar';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import { formatPaise } from '../../utils/money';

function nameFor(members, userId) {
  return members.find((m) => m.user.id === userId)?.user.name || 'Unknown';
}

export default function BalancesPanel({ members, balances, suggestions, onSettle }) {
  const entries = Object.entries(balances || {}).filter(([, v]) => v !== 0);
  const allSettled = entries.length === 0;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h3 className="mb-3 text-sm font-medium text-ink">Member balances</h3>
        {allSettled ? (
          <EmptyState icon={Check} title="Everyone is settled up" />
        ) : (
          <div className="flex flex-col gap-2">
            {entries.map(([userId, amount]) => (
              <div key={userId} className="flex items-center justify-between rounded-lg border border-border px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <Avatar name={nameFor(members, userId)} size={28} />
                  <span className="text-sm text-ink">{nameFor(members, userId)}</span>
                </div>
                <span className={`text-sm font-medium ${amount > 0 ? 'text-accent' : 'text-danger'}`}>
                  {amount > 0 ? 'gets back ' : 'owes '}
                  {formatPaise(Math.abs(amount))}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {suggestions && suggestions.length > 0 && (
        <div>
          <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-ink">
            <Scale size={15} /> Suggested settlements
          </h3>
          <div className="flex flex-col gap-2">
            {suggestions.map((s, i) => (
              <div key={i} className="flex items-center justify-between rounded-lg bg-bg px-3.5 py-2.5">
                <p className="text-sm text-ink">
                  <span className="font-medium">{nameFor(members, s.fromId)}</span> pays{' '}
                  <span className="font-medium">{nameFor(members, s.toId)}</span>{' '}
                  <span className="font-medium text-accent">{formatPaise(s.amount)}</span>
                </p>
                <Button size="sm" variant="outline" onClick={() => onSettle(s)}>
                  Record
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
