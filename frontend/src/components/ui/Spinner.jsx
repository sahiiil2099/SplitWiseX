export default function Spinner({ className = '', label = 'Loading' }) {
  return (
    <div className={`flex items-center justify-center py-10 ${className}`} role="status">
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-accent" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
