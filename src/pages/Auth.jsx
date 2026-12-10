import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { api, isDemo } from '../lib/api'

export default function Auth() {
  const nav = useNavigate()
  const from = useLocation().state?.from || '/'
  const [tab, setTab] = useState('login')
  const [form, setForm] = useState({ email: '', password: '', full_name: '', role: 'volunteer' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e, creds) {
    e?.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (tab === 'signup' && !creds) await api.signUp(form)
      else await api.signIn(creds || form)
      nav(from, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container page">
      <div className="auth">
        <h1>{tab === 'login' ? 'Bon retour' : 'Rejoindre Main Tendue'}</h1>
        <p className="page-sub">{tab === 'login' ? 'Connectez-vous pour participer.' : 'Créez votre compte en quelques secondes.'}</p>

        <div className="tabs">
          <button className={tab === 'login' ? 'active' : ''} onClick={() => setTab('login')}>Connexion</button>
          <button className={tab === 'signup' ? 'active' : ''} onClick={() => setTab('signup')}>Inscription</button>
        </div>

        <form className="form" onSubmit={submit}>
          {tab === 'signup' && (
            <>
              <label className="field"><span>Nom complet</span>
                <input className="input" required value={form.full_name} onChange={set('full_name')} />
              </label>
              <div className="field"><span>Je suis</span>
                <div className="choice">
                  <label><input type="radio" name="role" value="volunteer" checked={form.role === 'volunteer'} onChange={set('role')} />
                    <span><strong>Bénévole</strong><small>Je participe aux actions</small></span></label>
                  <label><input type="radio" name="role" value="organizer" checked={form.role === 'organizer'} onChange={set('role')} />
                    <span><strong>Organisateur</strong><small>Je publie des initiatives</small></span></label>
                </div>
              </div>
            </>
          )}
          <label className="field"><span>E-mail</span>
            <input className="input" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
          </label>
          <label className="field"><span>Mot de passe</span>
            <input className="input" type="password" required minLength={6} autoComplete={tab === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={set('password')} />
          </label>
          {error && <div className="alert alert-error">{error}</div>}
          <button className="btn btn-primary btn-lg btn-block" disabled={busy}>
            {busy ? 'Patientez…' : tab === 'login' ? 'Se connecter' : 'Créer mon compte'}
          </button>
        </form>

        {isDemo && (
          <div className="demo-accounts">
            <p>Comptes de démonstration (mode démo uniquement)</p>
            <button className="btn btn-block" disabled={busy} onClick={(e) => submit(e, { email: 'benevole@demo.mr', password: 'demo1234' })}>Entrer comme bénévole</button>
            <button className="btn btn-block" disabled={busy} onClick={(e) => submit(e, { email: 'organisateur@demo.mr', password: 'demo1234' })}>Entrer comme organisateur</button>
          </div>
        )}
      </div>
    </div>
  )
}
