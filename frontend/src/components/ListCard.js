export default function ListCard({ title, subtitle = '', action = null, children }) {
  return (
    <div className="card-base list-card">
      <div className="chart-head">
        <div>
          <h4 className="chart-title">{title}</h4>
          {subtitle && <p className="chart-subtitle">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="list-body">{children}</div>
    </div>
  );
}