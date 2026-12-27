import { useState } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Button from '../ui/Button';
import ErrorBanner from '../ui/ErrorBanner';
import { groupService } from '../../api/groupService';
import { getErrorMessage } from '../../utils/errors';

export default function CreateGroupModal({ open, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) {
      setFieldError('Group name is required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const { group } = await groupService.create({ name: name.trim() });
      setName('');
      onCreated(group);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Create a group">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <ErrorBanner message={error} />
        <Input
          label="Group name"
          placeholder="e.g. Goa Trip, Flatmates"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={fieldError}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Create group
          </Button>
        </div>
      </form>
    </Modal>
  );
}
