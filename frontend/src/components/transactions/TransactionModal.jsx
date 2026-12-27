import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';
import ErrorBanner from '../ui/ErrorBanner';
import { transactionService } from '../../api/transactionService';
import { categoryService } from '../../api/categoryService';
import { getErrorMessage } from '../../utils/errors';
import { rupeesToPaise, paiseToRupeeInput } from '../../utils/money';
import { toDateInputValue } from '../../utils/date';

const emptyForm = { type: 'EXPENSE', amount: '', note: '', date: toDateInputValue(), categoryId: '' };

export default function TransactionModal({ open, onClose, onSaved, categories, onCategoryCreated, editing }) {
  const [form, setForm] = useState(emptyForm);
  const [newCategory, setNewCategory] = useState('');
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [saving, setSaving] = useState(false);
  const [creatingCategory, setCreatingCategory] = useState(false);

  useEffect(() => {
    if (!open) return;
    setApiError('');
    setErrors({});
    setNewCategory('');
    if (editing) {
      setForm({
        type: editing.type,
        amount: paiseToRupeeInput(editing.amount),
        note: editing.note || '',
        date: toDateInputValue(editing.date),
        categoryId: editing.categoryId || '',
      });
    } else {
      setForm(emptyForm);
    }
  }, [open, editing]);

  function validate() {
    const e = {};
    const paise = rupeesToPaise(form.amount);
    if (!paise || paise <= 0) e.amount = 'Enter an amount greater than 0';
    if (!form.date) e.date = 'Date is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleAddCategory() {
    if (!newCategory.trim()) return;
    setCreatingCategory(true);
    setApiError('');
    try {
      const { category } = await categoryService.create({ name: newCategory.trim() });
      onCategoryCreated(category);
      setForm((f) => ({ ...f, categoryId: category.id }));
      setNewCategory('');
    } catch (err) {
      setApiError(getErrorMessage(err));
    } finally {
      setCreatingCategory(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    setApiError('');
    const payload = {
      type: form.type,
      amount: rupeesToPaise(form.amount),
      note: form.note || undefined,
      date: form.date,
      categoryId: form.categoryId || undefined,
    };

    try {
      if (editing) {
        await transactionService.update(editing.id, payload);
      } else {
        await transactionService.create(payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setApiError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit transaction' : 'Add transaction'}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <ErrorBanner message={apiError} />

        <div className="flex gap-2">
          {['EXPENSE', 'INCOME'].map((t) => (
            <button
              type="button"
              key={t}
              onClick={() => setForm({ ...form, type: t })}
              className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                form.type === t
                  ? t === 'EXPENSE'
                    ? 'border-danger bg-danger-soft text-danger'
                    : 'border-accent bg-accent-soft text-accent'
                  : 'border-border text-ink-soft hover:bg-bg'
              }`}
            >
              {t === 'EXPENSE' ? 'Expense' : 'Income'}
            </button>
          ))}
        </div>

        <Input
          label="Amount (₹)"
          type="number"
          step="0.01"
          min="0"
          placeholder="0.00"
          value={form.amount}
          onChange={(e) => setForm({ ...form, amount: e.target.value })}
          error={errors.amount}
        />

        <Input
          label="Date"
          type="date"
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
          error={errors.date}
        />

        <Select
          label="Category (optional)"
          value={form.categoryId}
          onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
        >
          <option value="">No category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>

        <div className="-mt-2 flex gap-2">
          <input
            placeholder="New category name"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm
              placeholder:text-ink-soft/60 focus:border-accent focus:outline-none"
          />
          <Button type="button" variant="outline" size="sm" loading={creatingCategory} onClick={handleAddCategory}>
            Add
          </Button>
        </div>

        <Input
          label="Note (optional)"
          placeholder="e.g. Groceries for the week"
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
        />

        <div className="mt-2 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {editing ? 'Save changes' : 'Add transaction'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
