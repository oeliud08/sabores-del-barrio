import { useEffect, useMemo, useState } from 'react'
import { getRestaurants } from '../services/api'
import Header from '../components/Header'
import FilterPills from '../components/FilterPills'
import RestaurantCard from '../components/RestaurantCard'
import RestaurantDetail from '../components/RestaurantDetail'
import './Catalog.css'


// Catalog page: loads restaurants and composes the components.
// It owns the state. The components only show what they receive.
// SearchBar is rendered only inside Header, never here.
export default function Catalog() {
  const [restaurants, setRestaurants] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Todos')
  const [onlyOpen, setOnlyOpen] = useState(false)
  // Selected restaurant for the detail view. Null means closed.
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    getRestaurants()
      .then((data) => {
        setRestaurants(data)
        setLoading(false)
      })
      .catch((err) => {
        setError(err.message)
        setLoading(false)
      })
  }, [])

  const categories = useMemo(() => {
    const list = [...new Set(restaurants.map((r) => r.category))]
    return ['Todos', ...list]
  }, [restaurants])

  const filtered = useMemo(() => {
    const text = search.toLowerCase()
    return restaurants.filter((restaurant) => {
      const haystack = [
        restaurant.name,
        restaurant.category,
        restaurant.description,
        ...restaurant.menu_items.map((item) => item.name),
      ]
        .join(' ')
        .toLowerCase()
      if (text && !haystack.includes(text)) return false
      if (category !== 'Todos' && restaurant.category !== category) {
        return false
      }
      if (onlyOpen && !restaurant.is_open) return false
      return true
    })
  }, [restaurants, search, category, onlyOpen])

  if (loading) return <p>Cargando restaurantes...</p>
  if (error) return <p>Error: {error}</p>

  return (
    <div>
      <Header
        count={restaurants.length}
        search={search}
        onSearchChange={setSearch}
      />
      <FilterPills
        categories={categories}
        category={category}
        onCategoryChange={setCategory}
        onlyOpen={onlyOpen}
        onOnlyOpenChange={setOnlyOpen}
      />
      <main className="wrap">
        <div className="section-head">
          <div>
            <h2>Todos los negocios de la comunidad</h2>
            <p>Toca cualquier tarjeta para ver su menú completo o envía WhatsApp directo.</p>
          </div>
          <span className="count">
            {filtered.length} de {restaurants.length} negocios
          </span>
        </div>

        <div className="grid">
          {filtered.map((restaurant) => (
            <RestaurantCard
              key={restaurant.id}
              restaurant={restaurant}
              onClick={() => setSelected(restaurant)}
            />
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="empty">
            <h3>Nada con ese antojo por aquí</h3>
            <p>No encontramos negocios con esa búsqueda o filtro.</p>
          </div>
        )}
      </main>

      <RestaurantDetail
        restaurant={selected}
        onClose={() => setSelected(null)}
      />
    </div>
  )
}