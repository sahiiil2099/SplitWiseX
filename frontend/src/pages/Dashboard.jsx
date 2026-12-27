import { useCallback, useEffect, useState } from 'react';
import { Plus, Wallet, TrendingUp, TrendingDown, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import StatCard from '../components/ui/StatCard';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import ErrorBanner from '../components/ui/ErrorBanner';
import TrendChart from '../components/charts/TrendChart';
import CategoryBreakdownChart from '../components/charts/CategoryBreakdownChart';
import TransactionList from '../components/transactions/TransactionList';
import TransactionModal from '../components/transactions/TransactionModal';
import { analyticsService } from '../api/analyticsService';
import { transactionService } from '../api/transactionService';
import { categoryService } from '../api/categoryService';
import { groupService } from '../api/groupService';
import { formatPaise } from '../utils/money';
import { getErrorMessage } from '../utils/errors';

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [monthly, setMonthly] = useState(null);
  const [recent, setRecent] = useState([]);
  const [categories, setCategories] = useState([]);
  const [groupCount, setGroupCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [summaryRes, monthlyRes, txRes, catRes, groupRes] = await Promise.all([
        analyticsService.summary(),
        analyticsService.monthly({}),
        transactionService.list({ limit: 5 }),
        categoryService.list(),
        groupService.list({ limit: 1 }),
      ]);
      setSummary(summaryRes);
      setMonthly(monthlyRes);
      setRecent(txRes.items);
      setCategories(catRes.categories);
      setGroupCount(groupRes.meta.totalCount);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  if (loading) return <Spinner />;
  if (error) return <ErrorBanner message={error} />;

  const balance = (summary?.totalIncome || 0) - (summary?.totalExpense || 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-medium text-ink">Dashboard</h1>
          <p className="text-sm text-ink-soft">Here's where your money stands.</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus size={16} /> Add transaction
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Net balance" value={formatPaise(balance)} accent="ink" icon={Wallet} />
        <StatCard
          label="Total income"
          value={formatPaise(summary?.totalIncome)}
          accent="accent"
          icon={TrendingUp}
        />
        <StatCard
          label="Total expenses"
          value={formatPaise(summary?.totalExpense)}
          accent="danger"
          icon={TrendingDown}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <h2 className="mb-4 text-sm font-medium text-ink">Income vs. expenses, last 6 months</h2>
          <TrendChart data={summary?.monthlyTrend || []} />
        </Card>
        <Card className="lg:col-span-2">
          <h2 className="mb-4 text-sm font-medium text-ink">This month by category</h2>
          <CategoryBreakdownChart data={monthly?.expenseByCategory || []} />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-medium text-ink">Recent transactions</h2>
            <Link to="/transactions" className="text-sm font-medium text-accent hover:underline">
              View all
            </Link>
          </div>
          <TransactionList transactions={recent} compact />
        </Card>

        <Card className="flex flex-col justify-between lg:col-span-2">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm font-medium text-ink">
              <Users size={16} /> Groups
            </div>
            <p className="text-sm text-ink-soft">
              You're part of <span className="font-medium text-ink">{groupCount}</span>{' '}
              {groupCount === 1 ? 'group' : 'groups'}.
            </p>
          </div>
          <Link to="/groups">
            <Button variant="outline" className="mt-4 w-full">
              Go to groups
            </Button>
          </Link>
        </Card>
      </div>

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={loadAll}
        categories={categories}
        onCategoryCreated={(c) => setCategories((prev) => [...prev, c])}
      />
    </div>
  );
}
