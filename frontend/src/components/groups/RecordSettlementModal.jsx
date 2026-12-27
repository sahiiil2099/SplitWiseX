import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';
import ErrorBanner from '../ui/ErrorBanner';
import { settlementService } from '../../api/settlementService';
import { getErrorMessage } from '../../utils/errors';
import { rupeesToPaise, paiseToRupeeInput } from '../../utils/money';

export default function RecordSettlementModal({ open, onClose, groupId, members, prefill, onSaved }) {
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFromId(prefill?.fromId || members[0]?.user.id || '');
    setToId(prefill?.toId || members[1]?.user.id || '');
    setAmount(prefill?.amount ? paiseToRupeeInput(prefill.amount) : '');
    setErrors({});
    setApiError('');
  }, [open, prefill, members]);

  function validate() {
    const e = {};
    if (!fromId || !toId) e.members = 'Choose both who paid and who received';
    if (fromId === toId) e.members = 'These must be two different members';
    const paise = rupeesToPaise(amount);
    if (!paise || paise <= 0) e.amount = 'Enter an amount greater than 0';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    if (!validate()) return;

    setSaving(true);
    setApiError('');
    try {
      await settlementService.create(groupId, { fromId, toId, amount: rupeesToPaise(amount) });
      onSaved();
      onClose();
    } catch (err) {
      setApiError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Record a settlement">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <ErrorBanner message={apiError} />
        <Select label="Paid by" value={fromId} onChange={(e) => setFromId(e.target.value)}>
          {members.map((m) => (
            <option key={m.user.id} value={m.user.id}>
              {m.user.name}
            </option>
          ))}
        </Select>
        <Select label="Received by" value={toId} onChange={(e) => setToId(e.target.value)}>
          {members.map((m) => (
            <option key={m.user.id} value={m.user.id}>
              {m.user.name}
            </option>
          ))}
        </Select>
        {errors.members && <p className="-mt-2 text-xs text-danger">{errors.members}</p>}
        <Input
          label="Amount (₹)"
          type="number"
          step="0.01"
          min="0"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={errors.amount}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Record payment
          </Button>
        </div>
      </form>
    </Modal>
  );
}
