import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';
import ErrorBanner from '../ui/ErrorBanner';
import { groupExpenseService } from '../../api/groupExpenseService';
import { getErrorMessage } from '../../utils/errors';
import { rupeesToPaise, formatPaise } from '../../utils/money';
import { toDateInputValue } from '../../utils/date';

export default function AddExpenseModal({ open, onClose, groupId, members, currentUserId, onSaved }) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(currentUserId);
  const [splitType, setSplitType] = useState('EQUAL');
  const [customAmounts, setCustomAmounts] = useState({});
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDescription('');
    setAmount('');
    setPaidBy(currentUserId);
    setSplitType('EQUAL');
    setCustomAmounts(Object.fromEntries(members.map((m) => [m.user.id, ''])));
    setErrors({});
    setApiError('');
  }, [open, members, currentUserId]);

  const totalPaise = rupeesToPaise(amount) || 0;
  const customTotalPaise = Object.values(customAmounts).reduce(
    (sum, v) => sum + (rupeesToPaise(v) || 0),
    0
  );
  const remainingPaise = totalPaise - customTotalPaise;

  function validate() {
    const e = {};
    if (!description.trim()) e.description = 'Description is required';
    if (!totalPaise || totalPaise <= 0) e.amount = 'Enter an amount greater than 0';
    if (splitType === 'CUSTOM' && totalPaise > 0 && remainingPaise !== 0) {
      e.custom = `Splits must add up to ${formatPaise(totalPaise)} (currently ${formatPaise(customTotalPaise)})`;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    if (!validate()) return;

    const payload = {
      description: description.trim(),
      amount: totalPaise,
      paidBy,
      splitType,
      date: toDateInputValue(),
    };
    if (splitType === 'CUSTOM') {
      payload.splits = members
        .map((m) => ({ userId: m.user.id, amount: rupeesToPaise(customAmounts[m.user.id]) || 0 }))
        .filter((s) => s.amount > 0);
    }

    setSaving(true);
    setApiError('');
    try {
      await groupExpenseService.create(groupId, payload);
      onSaved();
      onClose();
    } catch (err) {
      setApiError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add group expense" maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <ErrorBanner message={apiError} />

        <Input
          label="Description"
          placeholder="e.g. Dinner at the beach shack"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          error={errors.description}
        />

        <Input
          label="Amount (₹)"
          type="number"
          step="0.01"
          min="0"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={errors.amount}
        />

        <Select label="Paid by" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
          {members.map((m) => (
            <option key={m.user.id} value={m.user.id}>
              {m.user.id === currentUserId ? `${m.user.name} (you)` : m.user.name}
            </option>
          ))}
        </Select>

        <div className="flex gap-2">
          {['EQUAL', 'CUSTOM'].map((t) => (
            <button
              type="button"
              key={t}
              onClick={() => setSplitType(t)}
              className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                splitType === t
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-border text-ink-soft hover:bg-bg'
              }`}
            >
              {t === 'EQUAL' ? 'Split equally' : 'Custom split'}
            </button>
          ))}
        </div>

        {splitType === 'CUSTOM' && (
          <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
            {members.map((m) => (
              <div key={m.user.id} className="flex items-center justify-between gap-3">
                <span className="text-sm text-ink">
                  {m.user.id === currentUserId ? `${m.user.name} (you)` : m.user.name}
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={customAmounts[m.user.id] ?? ''}
                  onChange={(e) =>
                    setCustomAmounts((prev) => ({ ...prev, [m.user.id]: e.target.value }))
                  }
                  className="w-28 rounded-lg border border-border px-2.5 py-1.5 text-right text-sm
                    focus:border-accent focus:outline-none"
                />
              </div>
            ))}
            <p className={`text-xs ${remainingPaise === 0 ? 'text-accent' : 'text-ink-soft'}`}>
              {remainingPaise === 0
                ? 'Splits match the total.'
                : `Remaining to assign: ${formatPaise(remainingPaise)}`}
            </p>
            {errors.custom && <p className="text-xs text-danger">{errors.custom}</p>}
          </div>
        )}

        <div className="mt-2 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Add expense
          </Button>
        </div>
      </form>
    </Modal>
  );
}
