// Adds clearly-labelled example members who join the demo initiatives,
// then the demo organizer accepts / validates some of them (points + badges).
// Run after seed-demo.mjs:
//   DEMO_EMAIL=... DEMO_PASSWORD=... node scripts/seed-demo-members.mjs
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
    auth: { persistSession: false, autoRefreshToken: false, storageKey: `seed-${n++}` },
  })

const org = client()
const login = await org.auth.signInWithPassword({ email: DEMO_EMAIL, password: DEMO_PASSWORD })
if (login.error) throw login.error
const orgId = login.data.user.id

const { data: inis, error } = await org.from('initiatives').select('id, title, registration_mode').eq('organizer_id', orgId).order('date')
if (error) throw error
if (!inis.length) throw new Error('Run seed-demo.mjs first')

// [name, how many initiatives joined, how many validated]
const MEMBERS = [
  ['Aminetou M.', 6, 5],
  ['Sidi Mohamed O.', 5, 3],
  ['Mariem B.', 4, 2],
  ['Mohamed Lemine A.', 3, 1],
  ['Khadijetou S.', 3, 1],
  ['Cheikh T.', 2, 0],
]

// Resumable: members already created (by display name) are skipped.
const { data: withRegs } = await org.from('registrations').select('user:profiles(full_name)')
const done = new Set((withRegs ?? []).map((r) => r.user?.full_name))

for (const [i, [name, joinCount, validateCount]] of MEMBERS.entries()) {
  const full_name = `${name} · exemple`
  if (done.has(full_name)) {
    console.log(`${name}: déjà présent`)
    continue
  }
  const m = client()
  const email = `membre.exemple${i + 1}.${Date.now().toString(36)}@maintendue.test`
  const password = crypto.randomBytes(18).toString('base64url') // never needed again
  const su = await m.auth.signUp({ email, password, options: { data: { full_name } } })
  if (su.error) throw su.error
  if (!(await m.auth.getSession()).data.session) {
    const si = await m.auth.signInWithPassword({ email, password })
    if (si.error) throw si.error
  }
  const userId = (await m.auth.getUser()).data.user.id

  // rotate the starting initiative so counts are spread out
  const picks = [...inis.slice(i % inis.length), ...inis.slice(0, i % inis.length)].slice(0, joinCount)
  let validated = 0
  for (const ini of picks) {
    const j = await m.rpc('join_initiative', { p_initiative: ini.id })
    if (j.error) throw j.error
    const { data: reg } = await org.from('registrations').select('id').eq('initiative_id', ini.id).eq('user_id', userId).single()
    if (j.data === 'pending') {
      const a = await org.rpc('review_registration', { p_registration: reg.id, p_action: 'approve' })
      if (a.error) throw a.error
    }
    if (validated < validateCount) {
      const v = await org.rpc('review_registration', { p_registration: reg.id, p_action: 'validate' })
      if (v.error) throw v.error
      validated++
    }
  }
  console.log(`${name}: ${picks.length} participations, ${validated} validées`)
}
