import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { api } from '../lib/api'
import { CATEGORIES } from '../lib/constants'
import { CategoryIcon, Empty, InitiativeCard } from '../components/ui'

export default function Initiatives() {
  const [params, setParams] = useSearchParams()
  const when = params.get('vue') === 'terminees' ? 'past' : 'upcoming'
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const t = setTimeout(() => {
      api.listInitiatives({ search, category, when }).then(setItems).catch((e) => { setError(e.message); setItems([]) })
    }, 200)
    return () => clearTimeout(t)
  }, [search, category, when])

  return (
    <div className="container page">
      <h1 className="page-title">Initiatives</h1>
      <p className="page-sub">{when === 'past' ? 'Les actions terminées et leurs résultats avant / après.' : 'Toutes les actions citoyennes ouvertes aux bénévoles.'}</p>

      <div className="toolbar">
        <div className="seg" role="tablist">
          <button role="tab" aria-selected={when === 'upcoming'} className={when === 'upcoming' ? 'active' : ''} onClick={() => setParams({})}>À venir</button>
          <button role="tab" aria-selected={when === 'past'} className={when === 'past' ? 'active' : ''} onClick={() => setParams({ vue: 'terminees' })}>Terminées</button>
        </div>
        <label className="search">
          <Search size={16} />
          <input className="input" placeholder="Rechercher un titre ou une ville" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <div className="pills">
          <button className={`pill ${!category ? 'active' : ''}`} onClick={() => setCategory('')}>Toutes</button>
          {CATEGORIES.map((c) => (
            <button key={c.id} className={`pill ${category === c.id ? 'active' : ''}`} onClick={() => setCategory(c.id)}>
              <CategoryIcon category={c.id} size={13} /> {c.label}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 20 }}>{error}</div>}
      {items === null ? (
        <div className="grid">{[0, 1, 2].map((i) => <div key={i} className="skeleton" />)}</div>
      ) : items.length ? (
        <div className="grid">{items.map((i) => <InitiativeCard key={i.id} ini={i} />)}</div>
      ) : (
        <Empty title="Aucun résultat">Essayez une autre recherche ou catégorie.</Empty>
      )}
    </div>
  )
}
