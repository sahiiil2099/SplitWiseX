import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Users, ChevronRight } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import ErrorBanner from '../components/ui/ErrorBanner';
import EmptyState from '../components/ui/EmptyState';
import CreateGroupModal from '../components/groups/CreateGroupModal';
import { groupService } from '../api/groupService';
import { getErrorMessage } from '../utils/errors';

export default function Groups() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await groupService.list({ limit: 50 });
      setGroups(res.items);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-medium text-ink">Groups</h1>
          <p className="text-sm text-ink-soft">Shared expenses with friends, roommates, or trips.</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus size={16} /> Create group
        </Button>
      </div>

      {error && <ErrorBanner message={error} />}

      {loading ? (
        <Spinner />
      ) : groups.length === 0 ? (
        <Card>
          <EmptyState
            icon={Users}
            title="No groups yet"
            description="Create a group to start splitting expenses with others."
            action={
              <Button onClick={() => setModalOpen(true)}>
                <Plus size={16} /> Create group
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => (
            <Link key={g.id} to={`/groups/${g.id}`}>
              <Card className="flex h-full flex-col justify-between transition-colors hover:border-accent/40">
                <div>
                  <h3 className="font-medium text-ink">{g.name}</h3>
                  <p className="mt-1 text-sm text-ink-soft">
                    {g._count.members} {g._count.members === 1 ? 'member' : 'members'}
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-1 text-sm font-medium text-accent">
                  View group <ChevronRight size={15} />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <CreateGroupModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={() => load()}
      />
    </div>
  );
}
