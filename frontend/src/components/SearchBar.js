import { FiSearch, FiX } from 'react-icons/fi';

export default function SearchBar({
  value,
  onChange,
  placeholder = 'Search...',
  onClear,
  className = '',
}) {
  return (
    <div className={`search-bar ${className}`}>
      <FiSearch size={16} />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {value && (
        <button
          className="search-clear"
          onClick={() => (onClear ? onClear() : onChange(''))}
          aria-label="Clear"
        >
          <FiX size={14} />
        </button>
      )}
    </div>
  );
}