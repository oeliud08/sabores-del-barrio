import './SearchBar.css'

// SearchBar component: controlled search input.
// Props: value (current text), onChange (called with the new text).
export default function SearchBar({ value, onChange }) {
  return (
    <div className="searchbar" role="search">
      <span><i className="bi bi-search"></i></span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Buscar tacos, alitas, pelonas..."
        aria-label="Buscar negocios o antojitos"
      />
    </div>
  )
}