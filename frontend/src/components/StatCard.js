export default function StatCard({
  label,
  value,
  icon: Icon = null,
  tone = 'primary', // primary | accent | success | warning | danger | info
  hint = null,
}) {
  return (
    <div className={`stat-tile stat-tile-${tone}`}>
      <div className="stat-tile-head">
        <span className="stat-tile-label">{label}</span>
        {Icon && (
          <span className={`stat-tile-icon stat-tile-icon-${tone}`}>
            <Icon size={18} />
          </span>
        )}
      </div>
      <div className="stat-tile-value">{value}</div>
      {hint && <div className="stat-tile-hint">{hint}</div>}
    </div>
  );
}