import { useCallback, useEffect, useState } from 'react';
import Card from '../components/ui/Card';
import Select from '../components/ui/Select';
import StatCard from '../components/ui/StatCard';
import Spinner from '../components/ui/Spinner';
import ErrorBanner from '../components/ui/ErrorBanner';
import TrendChart from '../components/charts/TrendChart';
import CategoryBreakdownChart from '../components/charts/CategoryBreakdownChart';
import { analyticsService } from '../api/analyticsService';
import { formatPaise } from '../utils/money';
import { getErrorMessage } from '../utils/errors';
import { MONTH_NAMES } from '../utils/date';

const now = new Date();
const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - i);

export default function Analytics() {
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [monthly, setMonthly] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [monthlyRes, summaryRes] = await Promise.all([
        analyticsService.monthly({ year, month }),
        analyticsService.summary(),
      ]);
      setMonthly(monthlyRes);
      setSummary(summaryRes);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-medium text-ink">Analytics</h1>
        <p className="text-sm text-ink-soft">Understand where your money goes.</p>
      </div>

      {error && <ErrorBanner message={error} />}

      <Card>
        <h2 className="mb-4 text-sm font-medium text-ink">Income vs. expenses, last 6 months</h2>
        {loading ? <Spinner /> : <TrendChart data={summary?.monthlyTrend || []} />}
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="w-40">
          {MONTH_NAMES.map((m, i) => (
            <option key={m} value={i + 1}>
              {m}
            </option>
          ))}
        </Select>
        <Select value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-28">
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard label="Income" value={formatPaise(monthly?.totalIncome)} accent="accent" />
            <StatCard label="Expenses" value={formatPaise(monthly?.totalExpense)} accent="danger" />
            <StatCard label="Net" value={formatPaise(monthly?.net)} accent="ink" />
          </div>

          <Card>
            <h2 className="mb-4 text-sm font-medium text-ink">
              Spending by category · {MONTH_NAMES[month - 1]} {year}
            </h2>
            <CategoryBreakdownChart data={monthly?.expenseByCategory || []} />
          </Card>
        </>
      )}
    </div>
  );
}
