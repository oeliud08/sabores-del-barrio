import './FilterPills.css'

// FilterPills component: category chips and the "only open" toggle.
// Props: categories, category, onCategoryChange, onlyOpen, onOnlyOpenChange.
export default function FilterPills({ categories, category, onCategoryChange, onlyOpen, onOnlyOpenChange }) {
  return (
    <div className="filters-bar">
      <div className="wrap">
        <div className="filters">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip ${category === cat ? 'active' : ''}`}
              onClick={() => onCategoryChange(cat)}
            >
              {cat}
            </button>
          ))}
          {/* <button
            type="button"
            className={`chip chip-open ${onlyOpen ? 'active' : ''}`}
            onClick={() => onOnlyOpenChange(!onlyOpen)}
          >
            ● Solo abiertos
          </button> */}
        </div>
      </div>
    </div>
  )
}