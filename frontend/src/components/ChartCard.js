export default function ChartCard({ title, subtitle = '', action = null, children, height = 260 }) {
  return (
    <div className="card-base chart-card">
      <div className="chart-head">
        <div>
          <h4 className="chart-title">{title}</h4>
          {subtitle && <p className="chart-subtitle">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="chart-body" style={{ height }}>
        {children}
      </div>
    </div>
  );
}