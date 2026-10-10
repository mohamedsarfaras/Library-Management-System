export default function Loading({ label = 'Loading...', variant = 'spinner' }) {
  if (variant === 'skeleton') {
    return (
      <div className="skeleton-wrap">
        <div className="skeleton-line skeleton-line-lg" />
        <div className="skeleton-line" />
        <div className="skeleton-line skeleton-line-sm" />
      </div>
    );
  }
  return (
    <div className="loading-state">
      <div className="spinner" />
      <span>{label}</span>
    </div>
  );
}