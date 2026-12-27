const variants = {
  primary: 'bg-ink text-white hover:bg-ink/90 disabled:bg-ink/40',
  accent: 'bg-accent text-white hover:bg-accent/90 disabled:bg-accent/40',
  outline: 'border border-border bg-surface text-ink hover:bg-bg disabled:opacity-50',
  ghost: 'text-ink-soft hover:text-ink hover:bg-bg disabled:opacity-50',
  danger: 'bg-danger text-white hover:bg-danger/90 disabled:bg-danger/40',
};

const sizes = {
  sm: 'text-sm px-3 py-1.5',
  md: 'text-sm px-4 py-2.5',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  loading = false,
  children,
  disabled,
  ...props
}) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium
        transition-colors duration-150 disabled:cursor-not-allowed
        ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}
