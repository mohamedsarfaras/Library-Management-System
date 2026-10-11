export default function ChartCard({ title, subtitle = '', action = null, children, height = 260 }) {
  const isAuto = height === 'auto';
  return (
    <div className="card-base chart-card">
      <div className="chart-head">
        <div>
          <h4 className="chart-title">{title}</h4>
          {subtitle && <p className="chart-subtitle">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div
        className="chart-body"
        data-auto={isAuto ? 'true' : 'false'}
        style={isAuto ? undefined : { height }}
      >
        {children}
      </div>
    </div>
  );
}