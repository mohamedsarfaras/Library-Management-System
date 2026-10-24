import { FiTrendingUp, FiAward } from 'react-icons/fi';
import BookCard from './BookCard';

const RANK_COLORS = ['#fbbf24', '#94a3b8', '#b45309']; // Gold, Silver, Bronze

export default function TrendingSection({ books = [], onViewDetails, limit = 4, title = "Trending This Month" }) {
  if (!books.length) return null;

  return (
    <div className="trending-section">
      <div className="trending-section-head d-flex justify-content-between align-items-center mb-3">
        <div className="trending-section-title d-flex align-items-center gap-2">
          <FiTrendingUp size={18} className="text-primary" />
          <span className="fw-bold fs-5">{title}</span>
        </div>
        <span className="badge-status badge-info">Top {limit} Books</span>
      </div>

      <div className="trending-section-grid" style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(limit, 4)}, 1fr)`, gap: '1rem' }}>
        {books.slice(0, limit).map((b, i) => {
          const rankColor = RANK_COLORS[i] || 'var(--color-surface-2)';
          const isTop3 = i < 3;
          
          return (
            <div 
              key={b.id ?? b.bookId} 
              className="trending-slot position-relative" 
              style={{ 
                background: 'var(--color-surface)', 
                borderRadius: 'var(--radius-md)', 
                padding: '12px', 
                border: isTop3 ? `2px solid ${rankColor}` : '1px solid var(--color-border)',
                boxShadow: isTop3 ? '0 4px 12px rgba(0,0,0,0.05)' : 'none'
              }}
            >
              <div 
                className="position-absolute d-flex align-items-center justify-content-center"
                style={{ 
                  top: '-10px', left: '-10px', 
                  background: rankColor, 
                  color: '#fff', 
                  width: '28px', height: '28px', 
                  borderRadius: '50%', 
                  fontWeight: 'bold',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                }}
              >
                {isTop3 ? <FiAward size={14} /> : `#${i + 1}`}
              </div>
              
              <BookCard book={b} onViewDetails={onViewDetails} />
            </div>
          );
        })}
      </div>
    </div>
  );
}