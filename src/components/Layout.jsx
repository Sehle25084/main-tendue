import { Link, NavLink, Outlet } from 'react-router-dom'
import { Home, Compass, Trophy, User, Plus, HandHeart } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { api, isDemo } from '../lib/api'
import { Avatar } from './ui'

export default function Layout() {
  const { profile } = useAuth()
  const isOrg = profile?.role === 'organizer'

  return (
    <>
      {isDemo && (
        <div className="demo-banner">
          Mode démo : Supabase n’est pas configuré, les données d’exemple sont stockées dans ce navigateur.
          <button onClick={() => { api.resetDemo(); location.assign('/') }}>Réinitialiser</button>
        </div>
      )}
      <header className="nav">
        <div className="container nav-inner">
          <Link to="/" className="brand"><HandHeart size={24} className="brand-icon" /> Main Tendue</Link>
          <nav className="nav-links">
            <NavLink to="/" end>Accueil</NavLink>
            <NavLink to="/initiatives">Initiatives</NavLink>
            <NavLink to="/classement">Classement</NavLink>
          </nav>
          <div className="nav-right">
            {isOrg && (
              <Link to="/creer" className="btn btn-sm btn-primary"><Plus size={16} /> Créer</Link>
            )}
            {profile ? (
              <Link to="/profil" className="nav-user">
                <Avatar profile={profile} />
                <span className="nav-name">{profile.full_name}</span>
                {!isOrg && <span className="nav-points">{profile.points} pts</span>}
              </Link>
            ) : (
              <Link to="/connexion" className="btn btn-sm">Se connecter</Link>
            )}
          </div>
        </div>
      </header>

      <main><Outlet /></main>

      <footer className="footer">
        <div className="container">
          <span>Main Tendue · L’engagement citoyen en Mauritanie</span>
          <span>Propulsé par Supabase</span>
        </div>
      </footer>

      <nav className="tabbar">
        <NavLink to="/" end><Home size={20} />Accueil</NavLink>
        <NavLink to="/initiatives"><Compass size={20} />Initiatives</NavLink>
        <NavLink to="/classement"><Trophy size={20} />Classement</NavLink>
        <NavLink to={profile ? '/profil' : '/connexion'}><User size={20} />{profile ? 'Profil' : 'Connexion'}</NavLink>
      </nav>
    </>
  )
}
