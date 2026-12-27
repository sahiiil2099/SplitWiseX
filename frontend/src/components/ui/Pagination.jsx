import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ meta, onPageChange }) {
  if (!meta || meta.totalPages <= 1) return null;
  const { page, totalPages } = meta;

  return (
    <div className="flex items-center justify-between border-t border-border pt-4">
      <p className="text-sm text-ink-soft">
        Page {page} of {totalPages}
      </p>
      <div className="flex gap-2">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm
            text-ink disabled:opacity-40 enabled:hover:bg-bg"
        >
          <ChevronLeft size={15} /> Prev
        </button>
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm
            text-ink disabled:opacity-40 enabled:hover:bg-bg"
        >
          Next <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}
