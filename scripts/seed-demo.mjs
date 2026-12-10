// Creates a clearly-labelled demo organizer and example initiatives in Supabase.
// Usage: DEMO_EMAIL=... DEMO_PASSWORD=... node scripts/seed-demo.mjs
// Reads VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY from .env (public anon key only).
import fs from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const env = Object.fromEntries(
  fs.readFileSync('.env', 'utf8').trim().split(/\r?\n/).map((l) => l.split(/=(.*)/s).slice(0, 2)),
)
const { DEMO_EMAIL, DEMO_PASSWORD } = process.env
if (!DEMO_EMAIL || !DEMO_PASSWORD) throw new Error('Set DEMO_EMAIL and DEMO_PASSWORD')

const sb = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } })

let { data, error } = await sb.auth.signInWithPassword({ email: DEMO_EMAIL, password: DEMO_PASSWORD })
if (error) {
  ;({ data, error } = await sb.auth.signUp({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    options: { data: { full_name: 'Compte démo · Main Tendue', role: 'organizer' } },
  }))
  if (error) throw error
}
const organizer_id = data.user.id

const { count } = await sb.from('initiatives').select('id', { count: 'exact', head: true }).eq('organizer_id', organizer_id)
if (count) {
  console.log(`Demo organizer already has ${count} initiatives, nothing to do.`)
  process.exit(0)
}

const at = (days, hour) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}
const note = '\n\nInitiative d’exemple publiée par le compte démo pour présenter la plateforme.'
const rows = [
  ['Grand nettoyage de la plage', 'proprete', 'Plage des pêcheurs, Nouakchott', at(3, 8), 40, 'auto',
    'Collecte des déchets plastiques le long de la plage. Gants et sacs fournis.'],
  ['Plantation d’arbres à Tevragh Zeina', 'plantation', 'Tevragh Zeina, Nouakchott', at(6, 9), 25, 'approval',
    'Plantation d’arbres pour ombrager les rues et freiner l’ensablement.'],
  ['Distribution de repas', 'solidarite', 'Centre-ville, Nouadhibou', at(9, 18), 15, 'auto',
    'Préparation et distribution de repas chauds aux familles dans le besoin.'],
  ['Soutien scolaire du samedi', 'education', 'Maison des jeunes, Nouadhibou', at(12, 10), 10, 'approval',
    'Aide aux devoirs en mathématiques et en français pour les collégiens.'],
  ['Rénovation d’une école', 'communaute', 'Arafat, Nouakchott', at(16, 8), 30, 'auto',
    'Peinture des salles de classe et réparation du mobilier scolaire.'],
  ['Collecte de vêtements', 'solidarite', 'Rosso', at(20, 15), 20, 'auto',
    'Tri et distribution de vêtements collectés pour les familles.'],
].map(([title, category, location, date, max_participants, registration_mode, description]) => ({
  organizer_id, title, category, location, date, max_participants, registration_mode, description: description + note,
}))

const ins = await sb.from('initiatives').insert(rows).select('id')
if (ins.error) throw ins.error
console.log(`Created ${ins.data.length} example initiatives.`)
