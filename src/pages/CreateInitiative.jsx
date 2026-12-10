import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ImagePlus } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { CATEGORIES } from '../lib/constants'
import { Empty, useToast } from '../components/ui'

export default function CreateInitiative() {
  const { user, profile, ready } = useAuth()
  const nav = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState({
    title: '', description: '', category: 'proprete', location: '', date: '', max_participants: 20, registration_mode: 'auto',
  })
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  if (!ready) return null
  if (!user) return <Navigate to="/connexion" state={{ from: '/creer' }} replace />
  if (profile && profile.role !== 'organizer')
    return <div className="container page"><Empty title="Espace organisateur">Seuls les comptes organisateurs peuvent publier une initiative.<br /><Link to="/initiatives" className="btn">Voir les initiatives</Link></Empty></div>

  function pick(e) {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > 5 * 1024 * 1024) return setError('Image trop lourde (5 Mo max)')
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (new Date(form.date) <= new Date()) return setError('Choisissez une date à venir')
    setBusy(true)
    try {
      const image_url = file ? await api.uploadImage(file) : null
      const ini = await api.createInitiative({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        date: new Date(form.date).toISOString(),
        max_participants: Number(form.max_participants),
        image_url,
      })
      toast('Initiative publiée')
      nav(`/initiatives/${ini.id}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container page" style={{ maxWidth: 760 }}>
      <h1 className="page-title">Nouvelle initiative</h1>
      <p className="page-sub">Quelques informations suffisent pour mobiliser des bénévoles.</p>

      <form className="form panel" style={{ marginTop: 28 }} onSubmit={submit}>
        <label className="upload">
          {preview ? <img src={preview} alt="" /> : <><ImagePlus size={22} /> Ajouter une image de couverture</>}
          <input type="file" accept="image/*" onChange={pick} />
        </label>
        <label className="field"><span>Titre</span>
          <input className="input" required minLength={3} maxLength={120} value={form.title} onChange={set('title')} placeholder="Ex. Nettoyage du marché Capitale" />
        </label>
        <label className="field"><span>Description</span>
          <textarea className="input" required maxLength={1200} value={form.description} onChange={set('description')} placeholder="Objectif, déroulement, matériel à prévoir…" />
        </label>
        <div className="row-2">
          <label className="field"><span>Catégorie</span>
            <select className="input" value={form.category} onChange={set('category')}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
          <label className="field"><span>Lieu</span>
            <input className="input" required value={form.location} onChange={set('location')} placeholder="Quartier, ville" />
          </label>
        </div>
        <div className="row-2">
          <label className="field"><span>Date et heure</span>
            <input className="input" type="datetime-local" required value={form.date} onChange={set('date')} />
          </label>
          <label className="field"><span>Participants maximum</span>
            <input className="input" type="number" min={1} max={1000} required value={form.max_participants} onChange={set('max_participants')} />
          </label>
        </div>
        <div className="field"><span>Mode d’inscription</span>
          <div className="choice">
            <label><input type="radio" name="mode" value="auto" checked={form.registration_mode === 'auto'} onChange={set('registration_mode')} />
              <span><strong>Automatique</strong><small>Les bénévoles rejoignent directement</small></span></label>
            <label><input type="radio" name="mode" value="approval" checked={form.registration_mode === 'approval'} onChange={set('registration_mode')} />
              <span><strong>Avec approbation</strong><small>Vous validez chaque demande</small></span></label>
          </div>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Publication…' : 'Publier l’initiative'}</button>
      </form>
    </div>
  )
}
