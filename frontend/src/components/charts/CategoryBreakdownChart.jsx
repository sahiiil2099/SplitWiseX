import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { formatPaise } from '../../utils/money';
import EmptyState from '../ui/EmptyState';
import { PieChart as PieIcon } from 'lucide-react';

const COLORS = ['#0F6E5D', '#C98A1E', '#C4432B', '#5B6472', '#1F4D45', '#8A6D1E', '#7A5047'];

export default function CategoryBreakdownChart({ data }) {
  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon={PieIcon}
        title="No expenses yet"
        description="Spending by category will show up here once you add an expense."
      />
    );
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={data}
          dataKey="amount"
          nameKey="category"
          innerRadius={60}
          outerRadius={95}
          paddingAngle={2}
        >
          {data.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="none" />
          ))}
        </Pie>
        <Tooltip formatter={(value) => formatPaise(value)} />
        <Legend
          layout="vertical"
          align="right"
          verticalAlign="middle"
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: 13, color: '#5B6472' }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
