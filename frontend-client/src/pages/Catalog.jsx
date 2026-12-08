import { useEffect, useMemo, useRef, useState } from 'react'
import { getRestaurants } from '../services/api'
import { getPermissionState, getCurrentLocation, watchLocation, stopWatching } from '../services/location'
import Header from '../components/Header'
import FilterPills from '../components/FilterPills'
import RestaurantCard from '../components/RestaurantCard'
import RestaurantDetail from '../components/RestaurantDetail'
import LocationModal from '../components/LocationModal'
import './Catalog.css'


// Catalog page: loads restaurants and composes the components.
// It owns the state. The components only show what they receive.
// SearchBar is rendered only inside Header, never here.
// Location is also owned here: label shown in Header, modal shown on load.
export default function Catalog() {
  const [restaurants, setRestaurants] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Todos')
  // Selected restaurant for the detail view. Null means closed.
  const [selected, setSelected] = useState(null)

  // Real-time location state. Default label is the home zone until detected.
  const [locationLabel, setLocationLabel] = useState('Col. San José y Privadas')
  const [location, setLocation] = useState(null)
  const [showLocationModal, setShowLocationModal] = useState(false)
  const [locationDenied, setLocationDenied] = useState(false)
  const watchIdRef = useRef(null)

  // Start real-time tracking and keep the label updated on every move.
  const startWatching = () => {
    if (watchIdRef.current != null) return
    watchIdRef.current = watchLocation((pos) => {
      setLocation({ lat: pos.lat, lon: pos.lon })
      setLocationLabel(pos.label)
    })
  }

  // "Permitir ubicación" in the modal: this click triggers the browser prompt.
  const handleAllowLocation = async () => {
    setShowLocationModal(false)
    try {
      const pos = await getCurrentLocation()
      setLocation({ lat: pos.lat, lon: pos.lon })
      setLocationLabel(pos.label)
      setLocationDenied(false)
      startWatching()
    } catch (err) {
      // err.code 1 = user denied the browser prompt.
      if (err.code === 1) {
        setLocationDenied(true)
        setShowLocationModal(true)
      }
    }
  }

  // On load: if we already have permission, track silently.
  // If not, show our modal explaining why we need it.
  useEffect(() => {
    getPermissionState().then((state) => {
      if (state === 'granted') {
        startWatching()
      } else if (state === 'denied') {
        setLocationDenied(true)
        setShowLocationModal(true)
      } else {
        setShowLocationModal(true)
      }
    })
    return () => stopWatching(watchIdRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Load the catalog, then refetch every 30 seconds, so a card appears
  // in the client page soon after its owner opens the store.
  useEffect(() => {
    let alive = true
    const load = () => {
      getRestaurants()
        .then((data) => {
          if (!alive) return
          setRestaurants(data)
          setLoading(false)
        })
        .catch((err) => {
          if (!alive) return
          setError(err.message)
          setLoading(false)
        })
    }
    load()
    const timer = setInterval(load, 30000)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [])

  // Categories and counts count only open restaurants: closed ones are hidden.
  const openRestaurants = useMemo(() => restaurants.filter((r) => r.is_open), [restaurants])

  const categories = useMemo(() => {
    const list = [...new Set(openRestaurants.map((r) => r.category))]
    return ['Todos', ...list]
  }, [openRestaurants])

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
      // A closed store is hidden from clients. When its owner opens it,
      // the next refetch shows its card again.
      if (!restaurant.is_open) return false
      return true
    })
  }, [restaurants, search, category])

  if (loading) return <p>Cargando restaurantes...</p>
  if (error) return <p>Error: {error}</p>

  return (
    <div>
      <Header
        count={openRestaurants.length}
        search={search}
        onSearchChange={setSearch}
        locationLabel={locationLabel}
        isLocated={location !== null}
        onRequestLocation={() => setShowLocationModal(true)}
      />
      <FilterPills
        categories={categories}
        category={category}
        onCategoryChange={setCategory}
      />
      <main className="wrap">
        <div className="section-head">
          <div>
            <h2>Todos los negocios de la comunidad</h2>
            <p>Toca cualquier tarjeta para ver su menú completo o envía WhatsApp directo.</p>
          </div>
          <span className="count">
            {filtered.length} de {openRestaurants.length} negocios abiertos
          </span>
        </div>

        <div className="grid">
          {filtered.map((restaurant) => (
            <RestaurantCard
              key={restaurant.id}
              restaurant={restaurant}
              onClick={() => restaurant.is_open && setSelected(restaurant)}
            />
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="empty">
            <h3>{openRestaurants.length === 0 ? 'Todos los negocios están cerrados por ahora' : 'Nada con ese antojo por aquí'}</h3>
            <p>{openRestaurants.length === 0 ? 'Vuelve más tarde: las tarjetas aparecen en cuanto cada negocio abre.' : 'No encontramos negocios abiertos con esa búsqueda o filtro.'}</p>
          </div>
        )}
      </main>

      <RestaurantDetail
        restaurant={selected}
        onClose={() => setSelected(null)}
      />

      <LocationModal
        open={showLocationModal}
        denied={locationDenied}
        onAllow={handleAllowLocation}
        onClose={() => setShowLocationModal(false)}
      />
    </div>
  )
}