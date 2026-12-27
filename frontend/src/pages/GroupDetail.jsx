import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, UserPlus, Plus, Shield } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import ErrorBanner from '../components/ui/ErrorBanner';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import Avatar from '../components/ui/Avatar';
import AddMemberModal from '../components/groups/AddMemberModal';
import AddExpenseModal from '../components/groups/AddExpenseModal';
import RecordSettlementModal from '../components/groups/RecordSettlementModal';
import BalancesPanel from '../components/groups/BalancesPanel';
import GroupExpenseList from '../components/groups/GroupExpenseList';
import { groupService } from '../api/groupService';
import { groupExpenseService } from '../api/groupExpenseService';
import { settlementService } from '../api/settlementService';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/errors';

export default function GroupDetail() {
  const { groupId } = useParams();
  const { user } = useAuth();

  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState({});
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [addExpenseOpen, setAddExpenseOpen] = useState(false);
  const [settlePrefill, setSettlePrefill] = useState(null);
  const [settleOpen, setSettleOpen] = useState(false);
  const [deletingExpense, setDeletingExpense] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const [groupRes, expensesRes, balancesRes, suggestionsRes] = await Promise.all([
        groupService.getOne(groupId),
        groupExpenseService.list(groupId, { limit: 20 }),
        settlementService.getBalances(groupId),
        settlementService.getSuggestions(groupId),
      ]);
      setGroup(groupRes.group);
      setExpenses(expensesRes.items);
      setBalances(balancesRes.balances);
      setSuggestions(suggestionsRes.suggestions);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDeleteExpense() {
    setDeleteLoading(true);
    try {
      await groupExpenseService.remove(groupId, deletingExpense.id);
      setDeletingExpense(null);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeleteLoading(false);
    }
  }

  if (loading) return <Spinner />;
  if (error && !group) return <ErrorBanner message={error} />;

  const isAdmin = group.members.find((m) => m.user.id === user.id)?.role === 'ADMIN';

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link to="/groups" className="flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
          <ArrowLeft size={15} /> All groups
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-medium text-ink">{group.name}</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setAddMemberOpen(true)} disabled={!isAdmin}>
              <UserPlus size={15} /> Add member
            </Button>
            <Button size="sm" onClick={() => setAddExpenseOpen(true)}>
              <Plus size={15} /> Add expense
            </Button>
          </div>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <h2 className="mb-3 text-sm font-medium text-ink">Expenses</h2>
          <GroupExpenseList expenses={expenses} currentUserId={user.id} onDelete={setDeletingExpense} />
        </Card>

        <div className="flex flex-col gap-5 lg:col-span-2">
          <Card>
            <h2 className="mb-3 text-sm font-medium text-ink">
              Members · {group.members.length}
            </h2>
            <div className="flex flex-col gap-2.5">
              {group.members.map((m) => (
                <div key={m.id} className="flex items-center gap-2.5">
                  <Avatar name={m.user.name} size={30} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-ink">
                      {m.user.id === user.id ? `${m.user.name} (you)` : m.user.name}
                    </p>
                  </div>
                  {m.role === 'ADMIN' && (
                    <span className="flex items-center gap-1 text-xs text-ink-soft">
                      <Shield size={12} /> Admin
                    </span>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <BalancesPanel
              members={group.members}
              balances={balances}
              suggestions={suggestions}
              onSettle={(s) => {
                setSettlePrefill(s);
                setSettleOpen(true);
              }}
            />
            <Button
              variant="ghost"
              size="sm"
              className="mt-4 w-full"
              onClick={() => {
                setSettlePrefill(null);
                setSettleOpen(true);
              }}
            >
              Record a custom payment
            </Button>
          </Card>
        </div>
      </div>

      <AddMemberModal
        open={addMemberOpen}
        onClose={() => setAddMemberOpen(false)}
        groupId={groupId}
        onAdded={load}
      />
      <AddExpenseModal
        open={addExpenseOpen}
        onClose={() => setAddExpenseOpen(false)}
        groupId={groupId}
        members={group.members}
        currentUserId={user.id}
        onSaved={load}
      />
      <RecordSettlementModal
        open={settleOpen}
        onClose={() => setSettleOpen(false)}
        groupId={groupId}
        members={group.members}
        prefill={settlePrefill}
        onSaved={load}
      />
      <ConfirmDialog
        open={!!deletingExpense}
        onClose={() => setDeletingExpense(null)}
        onConfirm={handleDeleteExpense}
        loading={deleteLoading}
        title="Delete expense"
        description="This removes the expense and its splits for everyone in the group."
      />
    </div>
  );
}
