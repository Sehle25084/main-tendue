// Adds finished example initiatives with before/after photos (Pexels, free license,
// illustration only) and example members whose participation was validated.
// Run after seed-demo.mjs:
//   DEMO_EMAIL=... DEMO_PASSWORD=... node scripts/seed-demo-results.mjs
import fs from 'node:fs'
import crypto from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const env = Object.fromEntries(
  fs.readFileSync('.env', 'utf8').trim().split(/\r?\n/).map((l) => l.split(/=(.*)/s).slice(0, 2)),
)
const { DEMO_EMAIL, DEMO_PASSWORD } = process.env
if (!DEMO_EMAIL || !DEMO_PASSWORD) throw new Error('Set DEMO_EMAIL and DEMO_PASSWORD')

let n = 0 // a distinct storage key per client, so sessions never collide
const client = () =>
  createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, storageKey: `results-${n++}` },
  })
const pexels = (id) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1400`
const daysAgo = (d, h) => {
  const t = new Date()
  t.setDate(t.getDate() - d)
  t.setHours(h, 0, 0, 0)
  return t.toISOString()
}
const note = '\n\nInitiative d’exemple publiée par le compte démo. Photos d’illustration (Pexels).'

const RESULTS = [
  {
    title: 'Plage de Nouakchott : 2 tonnes de déchets ramassées',
    category: 'proprete', location: 'Plage des pêcheurs, Nouakchott', date: daysAgo(18, 8), max_participants: 40,
    description: 'Une matinée pour débarrasser la plage des plastiques et filets abandonnés.',
    before: 2827735, after: 6898807,
  },
  {
    title: 'Plantation sur un terrain ensablé',
    category: 'plantation', location: 'Dar Naim, Nouakchott', date: daysAgo(32, 9), max_participants: 30,
    description: 'Un terrain vague transformé en espace planté pour freiner l’avancée du sable.',
    before: 15493827, after: 28662953,
  },
  {
    title: 'Nettoyage du port de pêche artisanale',
    category: 'proprete', location: 'Port artisanal, Nouadhibou', date: daysAgo(47, 7), max_participants: 25,
    description: 'Collecte des bouteilles et déchets plastiques accumulés entre les rochers du port.',
    before: 10186806, after: 6450008,
  },
]
const MEMBERS = ['Fatimetou E.', 'Brahim K.', 'Vatma S.', 'Ahmed Salem D.']

const signInOrganizer = async () => {
  const c = client()
  const { data, error } = await c.auth.signInWithPassword({ email: DEMO_EMAIL, password: DEMO_PASSWORD })
  if (error) throw error
  return { org: c, orgId: data.user.id }
}
let { org, orgId } = await signInOrganizer()

// Resumable: reuse initiatives already created by a previous (interrupted) run.
const { data: existing } = await org
  .from('initiatives').select('id, title, date').eq('organizer_id', orgId).in('title', RESULTS.map((r) => r.title))
if (existing?.length && existing.every((e) => new Date(e.date) < new Date())) {
  console.log('Finished example initiatives already exist, nothing to do.')
  process.exit(0)
}

// 1) Publish them with a near-future date so members can join.
const soon = new Date(Date.now() + 3600e3).toISOString()
const created = []
for (const r of RESULTS) {
  const found = existing?.find((e) => e.title === r.title)
  if (found) {
    created.push({ ...r, id: found.id })
    continue
  }
  const { data, error } = await org
    .from('initiatives')
    .insert({
      organizer_id: orgId, title: r.title, category: r.category, location: r.location, date: soon,
      max_participants: r.max_participants, registration_mode: 'auto', description: r.description + note,
      image_url: pexels(r.after), before_photos: [pexels(r.before)], result_photos: [pexels(r.after)],
    })
    .select('id')
    .single()
  if (error) throw error
  created.push({ ...r, id: data.id })
}

// Withdraw half-done registrations left by an interrupted run (keeps counts exact).
for (const ini of created) {
  const { data: stale } = await org.from('registrations').select('id').eq('initiative_id', ini.id).eq('status', 'confirmed')
  for (const r of stale ?? []) await org.rpc('review_registration', { p_registration: r.id, p_action: 'reject' })
}
const { data: doneRows } = await org
  .from('registrations').select('user:profiles(full_name)').in('initiative_id', created.map((c) => c.id)).eq('status', 'validated')
const doneCount = {}
for (const r of doneRows ?? []) doneCount[r.user.full_name] = (doneCount[r.user.full_name] || 0) + 1

// 2) Example members join, and the organizer validates their participation.
for (const [i, name] of MEMBERS.entries()) {
  const full_name = `${name} · exemple`
  if (doneCount[full_name] === created.length) {
    console.log(`${name}: déjà présent`)
    continue
  }
  ;({ org } = await signInOrganizer()) // fresh organizer session for every member
  let m = client()
  const email = `membre.resultat${i + 1}.${Date.now().toString(36)}@maintendue.test`
  const password = crypto.randomBytes(18).toString('base64url') // never needed again
  const su = await m.auth.signUp({ email, password, options: { data: { full_name } } })
  if (su.error) throw su.error
  if (!(await m.auth.getSession()).data.session) {
    const si = await m.auth.signInWithPassword({ email, password })
    if (si.error) throw si.error
  }
  const userId = (await m.auth.getUser()).data.user.id
  for (const ini of created) {
    let j = await m.rpc('join_initiative', { p_initiative: ini.id })
    for (let t = 0; t < 3 && j.error?.message === 'Connexion requise'; t++) {
      m = client() // session dropped: sign the member in again and retry
      const si = await m.auth.signInWithPassword({ email, password })
      if (si.error) throw si.error
      j = await m.rpc('join_initiative', { p_initiative: ini.id })
    }
    if (j.error) throw new Error(`${name} join: ${j.error.message}`)
    let reg = null
    for (let t = 0; t < 6 && !reg; t++) {
      if (t) await new Promise((r) => setTimeout(r, 500 * t))
      ;({ data: reg } = await org.from('registrations').select('id').eq('initiative_id', ini.id).eq('user_id', userId).maybeSingle())
      if (!reg && t === 2) ({ org } = await signInOrganizer())
    }
    if (!reg) throw new Error(`${name}: registration not visible to organizer`)
    const v = await org.rpc('review_registration', { p_registration: reg.id, p_action: 'validate' })
    if (v.error) throw v.error
  }
  console.log(`${name}: ${created.length} participations validées`)
}

// 3) Move them to their real (past) dates: they now show as finished.
for (const ini of created) {
  let res
  for (let t = 0; t < 4; t++) {
    res = await org.from('initiatives').update({ date: ini.date }).eq('id', ini.id).select('id')
    if (!res.error && res.data?.length) break
    ;({ org } = await signInOrganizer()) // session dropped: sign in again and retry
  }
  if (res.error || !res.data?.length) throw res.error ?? new Error(`could not update ${ini.title}`)
}
console.log(`Created ${created.length} finished initiatives with before/after photos.`)
