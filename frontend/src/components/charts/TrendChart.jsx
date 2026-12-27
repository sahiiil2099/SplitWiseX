import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { formatPaise } from '../../utils/money';
import { MONTH_NAMES } from '../../utils/date';

export default function TrendChart({ data }) {
  const chartData = data.map((d) => ({
    ...d,
    label: `${MONTH_NAMES[d.month - 1].slice(0, 3)}`,
  }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={chartData} barGap={4}>
        <CartesianGrid vertical={false} stroke="#E3E6EB" />
        <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#5B6472' }} axisLine={false} tickLine={false} />
        <YAxis
          tick={{ fontSize: 12, fill: '#5B6472' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}k`}
        />
        <Tooltip formatter={(value) => formatPaise(value)} />
        <Legend wrapperStyle={{ fontSize: 13 }} iconType="circle" iconSize={8} />
        <Bar dataKey="income" name="Income" fill="#0F6E5D" radius={[4, 4, 0, 0]} />
        <Bar dataKey="expense" name="Expense" fill="#C4432B" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
