import './FilterPills.css'

// FilterPills component: category chips.
// The catalog only shows open restaurants, so there is no "only open" chip.
// Props: categories, category, onCategoryChange.
export default function FilterPills({ categories, category, onCategoryChange }) {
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
        </div>
      </div>
    </div>
  )
}