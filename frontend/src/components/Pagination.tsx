import { useCallback, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export type PaginationType = {
  page_size?: number;
  page_from?: number;
  prev_pages?: false | number[];
  current_page: number;
  max_hits?: boolean;
  params?: string;
  last_page?: number;
  next_pages?: [];
  total_hits?: number;
};

interface Props {
  pagination: PaginationType;
  setPage: (page: number) => void;
}

const Pagination = ({ pagination, setPage }: Props) => {
  const { current_page, last_page, prev_pages, next_pages } = pagination;
  const current = current_page || 1;
  const last = last_page || current;
  const location = useLocation();
  const previous = current <= 2 ? 0 : current - 1;
  const handleKeyEvent = useCallback(
    (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        location.pathname.startsWith('/video/') ||
        target?.isContentEditable ||
        target?.closest('input, textarea, select, [contenteditable="true"]') ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return;
      if (event.key === 'ArrowLeft' && current > 1) setPage(previous);
      if (event.key === 'ArrowRight' && current < last) setPage(current + 1);
    },
    [current, last, location.pathname, previous, setPage],
  );
  useEffect(() => {
    window.addEventListener('keydown', handleKeyEvent);
    return () => window.removeEventListener('keydown', handleKeyEvent);
  }, [handleKeyEvent]);
  if (last <= 1) return null;
  const pages = Array.from(
    new Set([1, ...(prev_pages || []), current, ...(next_pages || []), last]),
  ).sort((a, b) => a - b);
  return (
    <nav className="pagination" aria-label="Pagination">
      <button
        className="icon-btn"
        aria-label="Previous page"
        disabled={current <= 1}
        onClick={() => setPage(previous)}
      >
        <ChevronLeft size={18} />
      </button>
      {pages.map(page => (
        <button
          key={page}
          className="pagination-page"
          aria-current={page === current ? 'page' : undefined}
          onClick={() => setPage(page === 1 ? 0 : page)}
        >
          {page}
        </button>
      ))}
      <button
        className="icon-btn"
        aria-label="Next page"
        disabled={current >= last}
        onClick={() => setPage(current + 1)}
      >
        <ChevronRight size={18} />
      </button>
    </nav>
  );
};

export default Pagination;
