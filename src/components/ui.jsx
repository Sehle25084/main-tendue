import { createContext, useCallback, useContext, useState } from 'react'
import { Link } from 'react-router-dom'
import { Calendar, MapPin, Users, ShieldCheck, Images, Sparkles, Sprout, HeartHandshake, BookOpen, Footprints, Flame, Award, Crown } from 'lucide-react'
import { categoryOf, coverFor, fmtDate, STATUS, TRUST } from '../lib/constants'

const CAT_ICONS = { Sparkles, Sprout, HeartHandshake, BookOpen, Users }
export const BADGE_ICONS = { footprints: Footprints, flame: Flame, award: Award, crown: Crown }

export function CategoryIcon({ category, size = 14 }) {
  const Icon = CAT_ICONS[categoryOf(category).icon] || Users
  return <Icon size={size} />
}

export function CategoryChip({ category }) {
  return (
    <span className="chip">
      <CategoryIcon category={category} size={13} /> {categoryOf(category).label}
    </span>
  )
}

export function Avatar({ profile, size }) {
  const initials = (profile?.full_name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  return (
    <span className={`avatar ${size === 'lg' ? 'avatar-lg' : ''}`}>
      {profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : initials}
    </span>
  )
}

export function Trust({ level = 1 }) {
  const t = TRUST[level] || TRUST[1]
  return (
    <span className={`trust trust-${level}`} title={t.hint}>
      <ShieldCheck size={14} /> {t.label}
      <span className="trust-dots">
        {[1, 2, 3].map((n) => <i key={n} className={n <= level ? 'on' : ''} />)}
      </span>
    </span>
  )
}

export function StatusChip({ status }) {
  const s = STATUS[status] || STATUS.pending
  return <span className={`chip tone-${s.tone}`}>{s.label}</span>
}

export function InitiativeCard({ ini }) {
  const pct = Math.min(100, Math.round((ini.participants_count / ini.max_participants) * 100))
  return (
    <Link to={`/initiatives/${ini.id}`} className="card">
      <div className="card-media">
        <img src={ini.image_url || coverFor(ini.category)} alt="" loading="lazy" />
        <CategoryChip category={ini.category} />
        {ini.before_photos?.length > 0 && ini.result_photos?.length > 0 && (
          <span className="chip chip-right"><Images size={13} /> Avant / Après</span>
        )}
      </div>
      <div className="card-body">
        <h3 className="card-title">{ini.title}</h3>
        <p className="card-desc">{ini.description}</p>
        <div className="meta">
          <span><MapPin size={14} /> {ini.location}</span>
          <span><Calendar size={14} /> {fmtDate(ini.date)}</span>
        </div>
        <div className="card-foot">
          {new Date(ini.date) < new Date() ? (
            <span className="meta"><span><Users size={14} /> {ini.participants_count} participants · Terminée</span></span>
          ) : (
            <>
              <span className="meta"><span><Users size={14} /> {ini.participants_count}/{ini.max_participants}</span></span>
              <span className="progress"><i style={{ width: `${pct}%` }} /></span>
            </>
          )}
          {ini.organizer && <Trust level={ini.organizer.trust_level} />}
        </div>
      </div>
    </Link>
  )
}

export function Empty({ title, children, action }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  )
}

const ToastCtx = createContext(() => {})
export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(null)
  const show = useCallback((m) => {
    setMsg(m)
    clearTimeout(show.t)
    show.t = setTimeout(() => setMsg(null), 3200)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && <div className="toast" role="status">{msg}</div>}
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)

// Drag (or use the keyboard) to compare the "before" and "after" photos.
export function BeforeAfter({ before, after }) {
  const [pos, setPos] = useState(50)
  return (
    <div className="ba" style={{ '--pos': `${pos}%` }}>
      <img src={after} alt="Après" className="ba-img" />
      <div className="ba-before"><img src={before} alt="Avant" className="ba-img" /></div>
      <span className="ba-label ba-label-l">Avant</span>
      <span className="ba-label ba-label-r">Après</span>
      <div className="ba-handle" aria-hidden="true"><span /></div>
      <input
        type="range" min="0" max="100" value={pos} onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Comparer avant et après" className="ba-range"
      />
    </div>
  )
}
