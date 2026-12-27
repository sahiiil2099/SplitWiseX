export default function Select({ label, error, className = '', id, children, ...props }) {
  const selectId = id || props.name;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={selectId} className="text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-ink
          transition-colors focus:outline-none
          ${error ? 'border-danger' : 'border-border focus:border-accent'}
          ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <span className="text-xs text-danger">{error}</span>}
    </div>
  );
}
