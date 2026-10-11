export default function SummaryCard({ label, value, sub = '', tone = 'primary', icon: Icon = null }) {
  return (
    <div className={`summary-card summary-card-${tone}`}>
      <div className="summary-card-head">
        <span className="summary-card-label">{label}</span>
        {Icon && (
          <span className="summary-card-icon">
            <Icon size={16} />
          </span>
        )}
      </div>
      <div className="summary-card-value">{value}</div>
      {sub && <div className="summary-card-sub">{sub}</div>}
    </div>
  );
}