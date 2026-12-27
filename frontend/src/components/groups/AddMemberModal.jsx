import { useState } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Button from '../ui/Button';
import ErrorBanner from '../ui/ErrorBanner';
import { groupService } from '../../api/groupService';
import { getErrorMessage } from '../../utils/errors';

export default function AddMemberModal({ open, onClose, groupId, onAdded }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setFieldError('Enter a valid email address');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await groupService.addMember(groupId, { email });
      setEmail('');
      onAdded();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add a member">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <ErrorBanner message={error} />
        <Input
          label="Email address"
          type="email"
          placeholder="friend@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldError}
        />
        <p className="text-xs text-ink-soft">
          They need an existing SplitWiseX account with this email.
        </p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Add member
          </Button>
        </div>
      </form>
    </Modal>
  );
}
