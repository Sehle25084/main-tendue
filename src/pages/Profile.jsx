import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { LogOut, Camera } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { coverFor, fmtDate } from '../lib/constants'
import { Avatar, BADGE_ICONS, Empty, StatusChip, Trust, useToast } from '../components/ui'

export default function Profile() {
  const { user, profile, ready, refresh } = useAuth()
  const nav = useNavigate()
  const toast = useToast()
  const [regs, setRegs] = useState([])
  const [organized, setOrganized] = useState([])
  const [badges, setBadges] = useState([])
  const [earned, setEarned] = useState([])

  useEffect(() => {
    if (!user) return
    refresh()
    api.userRegistrations(user.id).then(setRegs)
    api.organizedInitiatives(user.id).then(setOrganized)
    api.badges().then(setBadges)
    api.userBadges(user.id).then((b) => setEarned(b.map((x) => x.badge_id)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  if (!ready) return null
  if (!user) return <Navigate to="/connexion" state={{ from: '/profil' }} replace />
  if (!profile) return <div className="container page"><div className="skeleton" /></div>

  const isOrg = profile.role === 'organizer'

  async function changeAvatar(e) {
    const f = e.target.files?.[0]
    if (!f) return
    try {
      const url = await api.uploadImage(f)
      await api.updateProfile(user.id, { avatar_url: url })
      await refresh()
      toast('Photo mise à jour')
    } catch (err) { toast(err.message) }
  }

  async function logout() {
    await api.signOut()
    nav('/')
  }

  return (
    <div className="container page">
      <div className="profile-head">
        <label style={{ position: 'relative', cursor: 'pointer' }} title="Changer la photo">
          <Avatar profile={profile} size="lg" />
          <span className="chip" style={{ position: 'absolute', right: -4, bottom: -4, padding: '0 7px' }}><Camera size={13} /></span>
          <input type="file" accept="image/*" hidden onChange={changeAvatar} />
        </label>
        <div style={{ flex: 1 }}>
          <h1>{profile.full_name}</h1>
          <div className="meta" style={{ marginTop: 8 }}>
            <span className="chip tone-muted">{isOrg ? 'Organisateur' : 'Bénévole'}</span>
            {isOrg && <Trust level={profile.trust_level} />}
          </div>
        </div>
        <button className="btn btn-ghost" onClick={logout}><LogOut size={16} /> Déconnexion</button>
      </div>

      {isOrg ? (
        <>
          <div className="profile-stats">
            <div className="kpi"><div className="kpi-value">{organized.length}</div><div className="kpi-label">Initiatives</div></div>
            <div className="kpi"><div className="kpi-value">{organized.reduce((s, i) => s + i.participants_count, 0)}</div><div className="kpi-label">Participants</div></div>
            <div className="kpi"><div className="kpi-value">{profile.trust_level}/3</div><div className="kpi-label">Confiance</div></div>
          </div>
          <div className="section-head"><h2>Mes initiatives</h2><Link to="/creer" className="btn btn-sm btn-primary">Créer</Link></div>
          {organized.length ? (
            <div className="panel" style={{ padding: '8px 20px' }}>
              <div className="list">
                {organized.map((i) => (
                  <Link key={i.id} to={`/initiatives/${i.id}`} className="list-item">
                    <img className="thumb" src={i.image_url || coverFor(i.category)} alt="" />
                    <div className="grow"><div className="name">{i.title}</div><div className="sub">{fmtDate(i.date)} · {i.location}</div></div>
                    <span className="sub">{i.participants_count}/{i.max_participants}</span>
                  </Link>
                ))}
              </div>
            </div>
          ) : <Empty title="Aucune initiative" action={<Link to="/creer" className="btn btn-primary">Publier ma première initiative</Link>}>Lancez votre première action citoyenne.</Empty>}
        </>
      ) : (
        <>
          <div className="profile-stats">
            <div className="kpi"><div className="kpi-value">{profile.points}</div><div className="kpi-label">Points</div></div>
            <div className="kpi"><div className="kpi-value">{profile.validated_count}</div><div className="kpi-label">Validées</div></div>
            <div className="kpi"><div className="kpi-value">{regs.filter((r) => r.status !== 'rejected').length}</div><div className="kpi-label">Participations</div></div>
          </div>

          <div className="two-col">
            <section>
              <div className="section-head"><h2 style={{ fontSize: 24 }}>Mes participations</h2></div>
              {regs.length ? (
                <div className="panel" style={{ padding: '8px 20px' }}>
                  <div className="list">
                    {regs.map((r) => r.initiative && (
                      <Link key={r.id} to={`/initiatives/${r.initiative.id}`} className="list-item">
                        <img className="thumb" src={r.initiative.image_url || coverFor(r.initiative.category)} alt="" />
                        <div className="grow"><div className="name">{r.initiative.title}</div><div className="sub">{fmtDate(r.initiative.date)} · {r.initiative.location}</div></div>
                        <StatusChip status={r.status} />
                      </Link>
                    ))}
                  </div>
                </div>
              ) : <Empty title="Aucune participation" action={<Link to="/initiatives" className="btn btn-primary">Trouver une initiative</Link>}>Rejoignez votre première action.</Empty>}
            </section>
            <section>
              <div className="section-head"><h2 style={{ fontSize: 24 }}>Badges</h2></div>
              <div className="badges">
                {badges.map((b) => {
                  const Icon = BADGE_ICONS[b.icon]
                  const on = earned.includes(b.id)
                  return (
                    <div key={b.id} className={`badge ${on ? 'earned' : ''}`} title={b.description}>
                      <div className="badge-icon">{Icon && <Icon size={20} />}</div>
                      <strong>{b.name}</strong>
                      <small>{b.description}</small>
                    </div>
                  )
                })}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  )
}
