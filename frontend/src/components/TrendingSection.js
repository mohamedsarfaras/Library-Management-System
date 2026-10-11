import { FiTrendingUp } from 'react-icons/fi';
import BookCard from './BookCard';

export default function TrendingSection({ books = [], onViewDetails, limit = 4 }) {
  if (!books.length) return null;

  return (
    <div className="trending-section">
      <div className="trending-section-head">
        <div className="trending-section-title">
          <FiTrendingUp size={16} />
          <span>Trending</span>
        </div>
        <span className="trending-section-sub">Most borrowed this week</span>
      </div>

      <div className="trending-section-grid">
        {books.slice(0, limit).map((b, i) => (
          <div key={b.id ?? b.bookId} className="trending-slot">
            <span className="trending-rank-tag">#{i + 1}</span>
            <BookCard book={b} onViewDetails={onViewDetails} />
            <div className="trending-borrow-row">
              <span className="trending-borrow-label">Total borrows</span>
              <span className="trending-borrow-value">{b.borrowCount}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}