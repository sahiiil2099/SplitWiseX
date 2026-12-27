const accentBorder = {
  ink: 'border-l-ink',
  accent: 'border-l-accent',
  amber: 'border-l-amber',
  danger: 'border-l-danger',
};

export default function StatCard({ label, value, accent = 'ink', icon: Icon }) {
  return (
    <div
      className={`rounded-2xl border border-border border-l-4 bg-surface p-5 ${accentBorder[accent]}`}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm text-ink-soft">{label}</p>
        {Icon && <Icon size={16} className="text-ink-soft" strokeWidth={1.5} />}
      </div>
      <p className="font-display mt-2 text-[28px] font-medium leading-none text-ink">{value}</p>
    </div>
  );
}
