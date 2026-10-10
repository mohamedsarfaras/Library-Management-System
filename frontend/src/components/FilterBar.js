export default function FilterBar({
  filters = [],
  values = {},
  onChange,
  sortOptions = [],
  sortValue,
  sortDir = 'asc',
  onSortChange,
  onSortDirChange,
}) {
  return (
    <div className="filter-bar">
      {filters.map((f) => (
        <div key={f.key} className="filter-item">
          <label className="filter-label">{f.label}</label>
          <select
            className="form-select form-select-sm"
            value={values[f.key] ?? ''}
            onChange={(e) => onChange(f.key, e.target.value)}
          >
            <option value="">All</option>
            {f.options.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      ))}

      {sortOptions.length > 0 && (
        <div className="filter-item">
          <label className="filter-label">Sort</label>
          <div className="d-flex gap-2">
            <select
              className="form-select form-select-sm"
              value={sortValue ?? ''}
              onChange={(e) => onSortChange?.(e.target.value)}
            >
              {sortOptions.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => onSortDirChange?.(sortDir === 'asc' ? 'desc' : 'asc')}
              title={sortDir === 'asc' ? 'Ascending' : 'Descending'}
            >
              {sortDir === 'asc' ? '↑' : '↓'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}