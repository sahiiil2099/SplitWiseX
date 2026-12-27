export default function Input({ label, error, className = '', id, ...props }) {
  const inputId = id || props.name;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-ink
          placeholder:text-ink-soft/60 transition-colors
          ${error ? 'border-danger' : 'border-border focus:border-accent'}
          focus:outline-none ${className}`}
        {...props}
      />
      {error && <span className="text-xs text-danger">{error}</span>}
    </div>
  );
}
