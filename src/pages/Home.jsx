import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Leaf } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { Empty, InitiativeCard } from '../components/ui'

export default function Home() {
  const { profile } = useAuth()
  const [stats, setStats] = useState(null)
  const [items, setItems] = useState(null)
  const [done, setDone] = useState([])

  useEffect(() => {
    api.stats().then(setStats).catch(() => setStats({ initiatives: 0, members: 0, validated: 0 }))
    api.listInitiatives({ limit: 6 }).then(setItems).catch(() => setItems([]))
    api.listInitiatives({ when: 'past', limit: 3 }).then(setDone).catch(() => setDone([]))
  }, [])

  return (
    <>
      <section className="hero">
        <div className="container">
          <span className="eyebrow"><Leaf size={14} /> Bénévolat · Mauritanie</span>
          <h1>Agir ensemble pour <em>nos quartiers</em>.</h1>
          <p className="lead">Trouvez une initiative près de chez vous, participez, et faites grandir votre impact.</p>
          <div className="hero-actions">
            <Link to="/initiatives" className="btn btn-primary btn-lg">Découvrir les initiatives <ArrowRight size={18} /></Link>
            {profile ? (
              <Link to="/creer" className="btn btn-lg">Publier une initiative</Link>
            ) : !profile ? (
              <Link to="/connexion" className="btn btn-lg">Rejoindre la communauté</Link>
            ) : null}
          </div>

          <div className="stats">
            <div className="stat"><div className="stat-value">{stats?.initiatives ?? '–'}</div><div className="stat-label">Initiatives publiées</div></div>
            <div className="stat"><div className="stat-value">{stats?.members ?? '–'}</div><div className="stat-label">Membres inscrits</div></div>
            <div className="stat"><div className="stat-value">{stats?.validated ?? '–'}</div><div className="stat-label">Participations validées</div></div>
          </div>
        </div>
      </section>

      <div className="container">
        <section className="section" style={{ marginTop: 24 }}>
          <div className="section-head">
            <div>
              <h2>Prochaines initiatives</h2>
              <p>Choisissez une action et rejoignez-la en un clic.</p>
            </div>
            <Link to="/initiatives" className="link-more">Tout voir <ArrowRight size={15} /></Link>
          </div>
          {items === null ? (
            <div className="grid">{[0, 1, 2].map((i) => <div key={i} className="skeleton" />)}</div>
          ) : items.length ? (
            <div className="grid">{items.map((i) => <InitiativeCard key={i.id} ini={i} />)}</div>
          ) : (
            <Empty title="Aucune initiative pour l’instant">Soyez le premier à en publier une.</Empty>
          )}
        </section>

        {done.length > 0 && (
          <section className="section">
            <div className="section-head">
              <div>
                <h2>Avant / Après</h2>
                <p>Des actions terminées, et leur impact en images.</p>
              </div>
              <Link to="/initiatives?vue=terminees" className="link-more">Toutes les actions terminées <ArrowRight size={15} /></Link>
            </div>
            <div className="grid">{done.map((i) => <InitiativeCard key={i.id} ini={i} />)}</div>
          </section>
        )}

        <section className="section" style={{ marginBottom: 80 }}>
          <div className="section-head"><h2>Comment ça marche</h2></div>
          <div className="steps">
            <div className="step"><div className="step-num">01</div><h3>Choisissez</h3><p>Parcourez les actions par catégorie ou par ville.</p></div>
            <div className="step"><div className="step-num">02</div><h3>Participez</h3><p>Inscription directe ou sur validation de l’organisateur.</p></div>
            <div className="step"><div className="step-num">03</div><h3>Progressez</h3><p>+50 points par participation validée, et des badges à débloquer.</p></div>
          </div>
        </section>
      </div>
    </>
  )
}
