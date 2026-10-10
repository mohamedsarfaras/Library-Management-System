export default function RankedListItem({ rank, title, subtitle, value, valueLabel = '' }) {
  return (
    <div className="ranked-item">
      <span className={`ranked-badge rank-${rank <= 3 ? rank : 'n'}`}>{rank}</span>
      <div className="ranked-main">
        <div className="ranked-title">{title}</div>
        {subtitle && <div className="ranked-subtitle">{subtitle}</div>}
      </div>
      <div className="ranked-value">
        <div className="ranked-value-num">{value}</div>
        {valueLabel && <div className="ranked-value-label">{valueLabel}</div>}
      </div>
    </div>
  );
}