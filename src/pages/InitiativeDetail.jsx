import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Calendar, MapPin, Users, UserCheck, ImagePlus } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { coverFor, fmtDateTime } from '../lib/constants'
import { Avatar, BeforeAfter, CategoryChip, Empty, StatusChip, Trust, useToast } from '../components/ui'

export default function InitiativeDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const { user, profile, refresh } = useAuth()
  const [ini, setIni] = useState(undefined)
  const [reg, setReg] = useState(null)
  const [regs, setRegs] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const isOwner = user && ini?.organizer_id === user.id

  const load = useCallback(async () => {
    const data = await api.getInitiative(id)
    setIni(data)
    if (user && data) {
      setReg(await api.myRegistration(id, user.id))
      if (data.organizer_id === user.id) setRegs(await api.listRegistrations(id))
    }
  }, [id, user])

  useEffect(() => { load().catch((e) => { setError(e.message); setIni(null) }) }, [load])

  async function join() {
    if (!user) return nav('/connexion', { state: { from: `/initiatives/${id}` } })
    setBusy(true); setError('')
    try {
      const status = await api.joinInitiative(id)
      toast(status === 'pending' ? 'Demande envoyée à l’organisateur' : 'Vous participez à cette initiative')
      await load()
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  async function review(regId, action) {
    setBusy(true); setError('')
    try {
      await api.reviewRegistration(regId, action)
      toast({ approve: 'Demande acceptée', reject: 'Inscription refusée', validate: 'Participation validée · +50 points' }[action])
      await load(); refresh()
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  async function addPhoto(e, kind) {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true); setError('')
    try {
      const url = await api.uploadImage(file)
      await api.addPhoto(id, url, kind)
      toast(kind === 'before' ? 'Photo « avant » ajoutée' : 'Photo « après » ajoutée')
      await load()
    } catch (err) { setError(err.message) } finally { setBusy(false); e.target.value = '' }
  }

  if (ini === undefined) return <div className="container page"><div className="skeleton" /></div>
  if (!ini) return <div className="container page"><Empty title="Initiative introuvable" action={<Link className="btn" to="/initiatives">Retour aux initiatives</Link>} /></div>

  const full = ini.participants_count >= ini.max_participants
  const past = new Date(ini.date) < new Date()
  const left = ini.max_participants - ini.participants_count
  const before = ini.before_photos ?? []
  const after = ini.result_photos ?? []

  return (
    <div className="container page">
      <Link to="/initiatives" className="back"><ArrowLeft size={16} /> Initiatives</Link>
      <div className="detail-cover"><img src={ini.image_url || coverFor(ini.category)} alt="" /></div>

      <div className="detail">
        <div>
          <CategoryChip category={ini.category} />
          <h1>{ini.title}</h1>
          <p className="desc">{ini.description}</p>

          {(before.length > 0 || after.length > 0 || isOwner) && (
            <section className="section" style={{ marginTop: 44 }}>
              <div className="section-head" style={{ marginBottom: 0 }}>
                <div>
                  <h2 style={{ fontSize: 24 }}>Avant / Après</h2>
                  <p>{before[0] && after[0] ? 'Faites glisser pour comparer.' : 'Montrez l’impact de l’action en images.'}</p>
                </div>
                {isOwner && (
                  <div className="actions">
                    <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
                      <ImagePlus size={15} /> Avant
                      <input type="file" accept="image/*" hidden onChange={(e) => addPhoto(e, 'before')} disabled={busy} />
                    </label>
                    <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
                      <ImagePlus size={15} /> Après
                      <input type="file" accept="image/*" hidden onChange={(e) => addPhoto(e, 'after')} disabled={busy} />
                    </label>
                  </div>
                )}
              </div>
              {before[0] && after[0] && <BeforeAfter before={before[0]} after={after[0]} />}
              {[['Avant', before, before[0] && after[0] ? 1 : 0], ['Après', after, before[0] && after[0] ? 1 : 0]].map(
                ([label, list, skip]) =>
                  list.length > skip && (
                    <div key={label} className="photo-group">
                      <h4>{label}</h4>
                      <div className="photos">{list.slice(skip).map((p, i) => <img key={i} src={p} alt={`${label} ${i + 1}`} />)}</div>
                    </div>
                  ),
              )}
              {!before.length && !after.length && (
                <p className="page-sub">Ajoutez une photo avant l’action, puis une après.</p>
              )}
            </section>
          )}

          {isOwner && (
            <section className="section" style={{ marginTop: 44 }}>
              <div className="section-head" style={{ marginBottom: 8 }}>
                <div><h2 style={{ fontSize: 24 }}>Participants</h2><p>Validez la participation après l’action pour attribuer les points.</p></div>
              </div>
              <div className="panel" style={{ padding: '8px 20px' }}>
                {regs.length ? (
                  <div className="list">
                    {regs.map((r) => (
                      <div key={r.id} className="list-item">
                        <Avatar profile={r.user} />
                        <div className="grow">
                          <div className="name">{r.user.full_name}</div>
                          <div className="sub">{r.user.points} pts</div>
                        </div>
                        <StatusChip status={r.status} />
                        <div className="actions">
                          {r.status === 'pending' && <>
                            <button className="btn btn-sm btn-primary" disabled={busy} onClick={() => review(r.id, 'approve')}>Accepter</button>
                            <button className="btn btn-sm btn-ghost" disabled={busy} onClick={() => review(r.id, 'reject')}>Refuser</button>
                          </>}
                          {r.status === 'confirmed' && <>
                            <button className="btn btn-sm btn-primary" disabled={busy} onClick={() => review(r.id, 'validate')}><UserCheck size={14} /> Valider</button>
                            <button className="btn btn-sm btn-ghost" disabled={busy} onClick={() => review(r.id, 'reject')}>Retirer</button>
                          </>}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <p className="page-sub" style={{ padding: '14px 0' }}>Aucune inscription pour le moment.</p>}
              </div>
            </section>
          )}
        </div>

        <aside className="side">
          <div className="panel">
            <div className="facts">
              <div className="fact"><Calendar size={18} /><div>{fmtDateTime(ini.date)}<small>Date</small></div></div>
              <div className="fact"><MapPin size={18} /><div>{ini.location}<small>Lieu</small></div></div>
              <div className="fact"><Users size={18} /><div>{ini.participants_count} / {ini.max_participants}<small>{full ? 'Complet' : `${left} place${left > 1 ? 's' : ''} restante${left > 1 ? 's' : ''}`}</small></div></div>
            </div>
            <div style={{ marginTop: 22 }}>
              {isOwner ? (
                <div className="alert alert-info">Vous organisez cette initiative.</div>
              ) : reg ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-start' }}>
                  <StatusChip status={reg.status} />
                  <p className="page-sub" style={{ margin: 0, fontSize: 13 }}>
                    {{ pending: 'L’organisateur va examiner votre demande.', confirmed: 'Les points seront attribués après validation de votre participation.', validated: 'Merci pour votre engagement !', rejected: 'Votre demande n’a pas été retenue.' }[reg.status]}
                  </p>
                  <Link to="/profil" className="link-more">Voir mes participations</Link>
                </div>
              ) : (
                <button className="btn btn-primary btn-lg btn-block" disabled={busy || full || past} onClick={join}>
                  {past ? 'Initiative terminée' : full ? 'Complet' : ini.registration_mode === 'approval' ? 'Demander à participer' : 'Participer'}
                </button>
              )}
              {!reg && !isOwner && !past && (
                <p className="page-sub" style={{ fontSize: 12.5, textAlign: 'center', marginTop: 10 }}>
                  {ini.registration_mode === 'approval' ? 'Inscription soumise à validation' : 'Inscription immédiate'}
                </p>
              )}
              {error && <div className="alert alert-error" style={{ marginTop: 12 }}>{error}</div>}
            </div>
          </div>

          {ini.organizer && (
            <div className="panel">
              <div className="organizer">
                <Avatar profile={ini.organizer} />
                <div><small>Organisé par</small>{ini.organizer.full_name}</div>
              </div>
              <div style={{ marginTop: 12 }}><Trust level={ini.organizer.trust_level} /></div>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
