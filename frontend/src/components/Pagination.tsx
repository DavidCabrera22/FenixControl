import { clsx } from 'clsx';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}

// Returns a compact window of page numbers, e.g. [1, '…', 4, 5, 6, '…', 12]
const getPageWindow = (current: number, total: number): (number | '…')[] => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | '…')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('…');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push('…');
  pages.push(total);
  return pages;
};

export const Pagination = ({ currentPage, totalPages, totalItems, itemsPerPage, onPageChange, itemLabel = 'resultados' }: PaginationProps) => {
  const safeTotal = Math.max(1, totalPages);
  const from = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const to = Math.min(currentPage * itemsPerPage, totalItems);

  return (
    <div className="flex items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800/80 px-4 md:px-6 py-3 md:py-4 bg-slate-50/30 dark:bg-slate-800/10">
      <p className="text-xs md:text-sm text-slate-500">
        <span className="font-bold text-slate-700 dark:text-slate-300">{from}–{to}</span> de <span className="font-bold text-slate-700 dark:text-slate-300">{totalItems}</span>
        <span className="hidden sm:inline"> {itemLabel}</span>
      </p>
      <div className="flex items-center gap-1 md:gap-1.5">
        <button
          type="button"
          aria-label="Página anterior"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className="flex items-center justify-center size-9 md:size-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 disabled:opacity-40 transition-colors"
        >
          <span className="material-symbols-outlined text-lg">chevron_left</span>
        </button>

        {/* Mobile: "2 / 5" */}
        <span className="sm:hidden min-w-12 text-center text-xs font-bold text-slate-700 dark:text-slate-300">
          {currentPage} / {safeTotal}
        </span>

        {/* Desktop: windowed page numbers */}
        <div className="hidden sm:flex items-center gap-1 md:gap-1.5">
          {getPageWindow(currentPage, safeTotal).map((page, i) =>
            page === '…' ? (
              <span key={`gap-${i}`} className="px-1 text-sm text-slate-400">…</span>
            ) : (
              <button
                type="button"
                key={page}
                onClick={() => onPageChange(page)}
                className={clsx(
                  'flex items-center justify-center size-8 rounded-lg border text-sm font-bold transition-colors',
                  currentPage === page
                    ? 'border-primary bg-primary text-white shadow-sm shadow-primary/20'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                )}
              >
                {page}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          aria-label="Página siguiente"
          onClick={() => onPageChange(Math.min(safeTotal, currentPage + 1))}
          disabled={currentPage >= safeTotal}
          className="flex items-center justify-center size-9 md:size-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 disabled:opacity-40 transition-colors"
        >
          <span className="material-symbols-outlined text-lg">chevron_right</span>
        </button>
      </div>
    </div>
  );
};
