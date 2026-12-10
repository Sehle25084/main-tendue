// Local demo backend: same API as the Supabase backend, stored in this browser only.
// Used automatically when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set.
// All data here is example data and is clearly labelled as such in the UI.

const KEY = 'maintendue-demo-v3'
const SESSION = 'maintendue-demo-session'
const POINTS = 50

const BADGES = [
  { id: 'first', name: 'Premier pas', description: 'Première participation validée', icon: 'footprints', threshold: 1 },
  { id: 'engaged', name: 'Engagé', description: '3 participations validées', icon: 'flame', threshold: 3 },
  { id: 'pillar', name: 'Pilier', description: '5 participations validées', icon: 'award', threshold: 5 },
  { id: 'hero', name: 'Héros local', description: '10 participations validées', icon: 'crown', threshold: 10 },
]

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now())
const inDays = (d, h = 9) => {
  const t = new Date()
  t.setDate(t.getDate() + d)
  t.setHours(h, 0, 0, 0)
  return t.toISOString()
}

function seed() {
  const now = new Date().toISOString()
  const p = (id, full_name, role, extra = {}) => ({
    id, full_name, role, avatar_url: null, trust_level: 1, points: 0, validated_count: 0, created_at: now, ...extra,
  })
  const profiles = [
    p('org-1', 'Association Nouakchott Verte', 'member', { trust_level: 3 }),
    p('org-2', 'Jeunes Solidaires de Nouadhibou', 'organizer', { trust_level: 2 }),
    p('vol-demo', 'Membre Démo', 'volunteer'),
    p('vol-1', 'Aminetou M.', 'volunteer', { points: 250, validated_count: 5 }),
    p('vol-2', 'Sidi O.', 'volunteer', { points: 150, validated_count: 3 }),
    p('vol-3', 'Mariem B.', 'volunteer', { points: 50, validated_count: 1 }),
  ]
  const users = [
    { email: 'benevole@demo.mr', password: 'demo1234', id: 'vol-demo' },
    { email: 'organisateur@demo.mr', password: 'demo1234', id: 'org-1' },
  ]
  const ini = (id, organizer_id, title, category, location, date, max, mode, description, count = 0) => ({
    id, organizer_id, title, category, location, date, max_participants: max, registration_mode: mode,
    description, participants_count: count, image_url: null, result_photos: [], created_at: now,
  })
  const initiatives = [
    ini('ini-1', 'org-1', 'Grand nettoyage de la plage', 'proprete', 'Plage des pêcheurs, Nouakchott', inDays(3, 8), 40, 'auto',
      'Collecte des déchets plastiques le long de la plage. Gants et sacs fournis.', 12),
    ini('ini-2', 'org-1', 'Plantation d’arbres à Tevragh Zeina', 'plantation', 'Tevragh Zeina, Nouakchott', inDays(6, 9), 25, 'approval',
      'Plantation de 200 arbres pour ombrager les rues et lutter contre l’ensablement.', 9),
    ini('ini-3', 'org-2', 'Distribution de repas', 'solidarite', 'Centre-ville, Nouadhibou', inDays(9, 18), 15, 'auto',
      'Préparation et distribution de repas chauds aux familles dans le besoin.', 14),
    ini('ini-4', 'org-2', 'Soutien scolaire du samedi', 'education', 'Maison des jeunes, Nouadhibou', inDays(12, 10), 10, 'approval',
      'Aide aux devoirs en mathématiques et en français pour les collégiens.', 3),
    ini('ini-5', 'org-1', 'Rénovation d’une école', 'communaute', 'Arafat, Nouakchott', inDays(16, 8), 30, 'auto',
      'Peinture des salles de classe et réparation du mobilier scolaire.', 6),
    ini('ini-6', 'org-2', 'Collecte de vêtements', 'solidarite', 'Rosso', inDays(20, 15), 20, 'auto',
      'Tri et distribution de vêtements collectés pour les familles.', 2),
  ]
  return { profiles, users, initiatives, registrations: [], user_badges: [] }
}

export function createDemoBackend() {
  let db
  try {
    db = JSON.parse(localStorage.getItem(KEY)) || seed()
  } catch {
    db = seed()
  }
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(db))
    } catch {
      throw new Error('Stockage local plein : utilisez une image plus légère.')
    }
  }
  save()

  const listeners = new Set()
  const currentId = () => {
    try {
      return localStorage.getItem(SESSION)
    } catch {
      return null
    }
  }
  const setSession = (id) => {
    if (id) localStorage.setItem(SESSION, id)
    else localStorage.removeItem(SESSION)
    const user = id ? { id } : null
    listeners.forEach((cb) => cb(user))
    return user
  }
  const requireUser = () => {
    const id = currentId()
    if (!id) throw new Error('Connexion requise')
    return id
  }
  const profile = (id) => db.profiles.find((x) => x.id === id) || null
  const withOrganizer = (i) => {
    const o = profile(i.organizer_id)
    return { ...i, organizer: o && { id: o.id, full_name: o.full_name, avatar_url: o.avatar_url, trust_level: o.trust_level } }
  }
  const wait = (v) => new Promise((r) => setTimeout(() => r(structuredClone(v)), 120))

  return {
    mode: 'demo',

    async getUser() {
      const id = currentId()
      return id && profile(id) ? { id } : null
    },
    onAuthChange(cb) {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    async signUp({ email, password, full_name, role }) {
      email = email.trim().toLowerCase()
      if (db.users.some((u) => u.email === email)) throw new Error('Un compte existe déjà avec cet e-mail')
      if (password.length < 6) throw new Error('Mot de passe : 6 caractères minimum')
      const id = uid()
      db.users.push({ email, password, id })
      db.profiles.push({
        id, full_name: full_name || email.split('@')[0], role: role === 'organizer' ? 'organizer' : 'volunteer',
        avatar_url: null, trust_level: 1, points: 0, validated_count: 0, created_at: new Date().toISOString(),
      })
      save()
      return setSession(id)
    },
    async signIn({ email, password }) {
      const u = db.users.find((x) => x.email === email.trim().toLowerCase() && x.password === password)
      if (!u) throw new Error('E-mail ou mot de passe incorrect')
      return setSession(u.id)
    },
    async signOut() {
      setSession(null)
    },

    async getProfile(id) {
      return wait(profile(id))
    },
    async updateProfile(id, patch) {
      const p = profile(id)
      const { full_name, avatar_url, role } = patch
      Object.assign(p, Object.fromEntries(Object.entries({ full_name, avatar_url, role }).filter(([, v]) => v !== undefined)))
      save()
      return wait(p)
    },

    async stats() {
      return wait({
        initiatives: db.initiatives.length,
        members: db.profiles.length,
        validated: db.profiles.reduce((s, p) => s + p.validated_count, 0),
      })
    },

    async listInitiatives({ search = '', category = '', limit, when = 'upcoming' } = {}) {
      const s = search.trim().toLowerCase()
      const now = new Date().toISOString()
      let list = db.initiatives
        .filter((i) => (when === 'past' ? i.date < now : i.date >= now))
        .filter((i) => !category || i.category === category)
        .filter((i) => !s || i.title.toLowerCase().includes(s) || i.location.toLowerCase().includes(s))
        .sort((a, b) => (when === 'past' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)))
      if (limit) list = list.slice(0, limit)
      return wait(list.map(withOrganizer))
    },
    async getInitiative(id) {
      const i = db.initiatives.find((x) => x.id === id)
      return wait(i ? withOrganizer(i) : null)
    },
    async createInitiative(input) {
      const me = requireUser()
      const i = { ...input, id: uid(), organizer_id: me, participants_count: 0, result_photos: [], created_at: new Date().toISOString() }
      db.initiatives.push(i)
      save()
      return wait(i)
    },
    async addPhoto(id, url, kind = 'after') {
      const me = requireUser()
      const i = db.initiatives.find((x) => x.id === id)
      if (i.organizer_id !== me) throw new Error('Action réservée à l’organisateur')
      if (kind === 'before') (i.before_photos ||= []).push(url)
      else i.result_photos.push(url)
      save()
      return wait(i)
    },
    async uploadImage(file) {
      requireUser()
      return resizeToDataUrl(file)
    },

    async joinInitiative(id) {
      const me = requireUser()
      const i = db.initiatives.find((x) => x.id === id)
      if (!i) throw new Error('Initiative introuvable')
      if (i.organizer_id === me) throw new Error('Vous organisez cette initiative')
      if (new Date(i.date) < new Date()) throw new Error('Initiative terminée')
      if (db.registrations.some((r) => r.initiative_id === id && r.user_id === me)) throw new Error('Vous êtes déjà inscrit')
      let status = 'pending'
      if (i.registration_mode === 'auto') {
        if (i.participants_count >= i.max_participants) throw new Error('Initiative complète')
        i.participants_count++
        status = 'confirmed'
      }
      db.registrations.push({ id: uid(), initiative_id: id, user_id: me, status, created_at: new Date().toISOString() })
      save()
      return wait(status)
    },
    async myRegistration(initiativeId, userId) {
      return wait(db.registrations.find((r) => r.initiative_id === initiativeId && r.user_id === userId) || null)
    },
    async listRegistrations(initiativeId) {
      const me = requireUser()
      const i = db.initiatives.find((x) => x.id === initiativeId)
      if (i?.organizer_id !== me) return []
      return wait(
        db.registrations
          .filter((r) => r.initiative_id === initiativeId)
          .map((r) => {
            const u = profile(r.user_id)
            return { ...r, user: { id: u.id, full_name: u.full_name, avatar_url: u.avatar_url, points: u.points } }
          }),
      )
    },
    async reviewRegistration(regId, action) {
      const me = requireUser()
      const r = db.registrations.find((x) => x.id === regId)
      if (!r) throw new Error('Inscription introuvable')
      const i = db.initiatives.find((x) => x.id === r.initiative_id)
      if (i.organizer_id !== me) throw new Error('Action réservée à l’organisateur')

      if (action === 'approve' && r.status === 'pending') {
        if (i.participants_count >= i.max_participants) throw new Error('Initiative complète')
        i.participants_count++
        r.status = 'confirmed'
      } else if (action === 'reject' && (r.status === 'pending' || r.status === 'confirmed')) {
        if (r.status === 'confirmed') i.participants_count--
        r.status = 'rejected'
      } else if (action === 'validate' && r.status === 'confirmed') {
        r.status = 'validated'
        const u = profile(r.user_id)
        u.points += POINTS
        u.validated_count++
        BADGES.filter((b) => b.threshold <= u.validated_count).forEach((b) => {
          if (!db.user_badges.some((x) => x.user_id === u.id && x.badge_id === b.id))
            db.user_badges.push({ user_id: u.id, badge_id: b.id, earned_at: new Date().toISOString() })
        })
        const orgValidated = db.registrations.filter(
          (x) => x.status === 'validated' && db.initiatives.find((y) => y.id === x.initiative_id)?.organizer_id === i.organizer_id,
        ).length
        const org = profile(i.organizer_id)
        org.trust_level = Math.max(org.trust_level, orgValidated >= 10 ? 3 : orgValidated >= 3 ? 2 : 1)
      } else {
        throw new Error('Action impossible pour ce statut')
      }
      save()
      return wait(r.status)
    },
    async userRegistrations(userId) {
      return wait(
        db.registrations
          .filter((r) => r.user_id === userId)
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .map((r) => {
            const i = db.initiatives.find((x) => x.id === r.initiative_id)
            return { ...r, initiative: i && { id: i.id, title: i.title, date: i.date, location: i.location, category: i.category, image_url: i.image_url } }
          }),
      )
    },
    async organizedInitiatives(userId) {
      return wait(db.initiatives.filter((i) => i.organizer_id === userId).sort((a, b) => a.date.localeCompare(b.date)).map(withOrganizer))
    },

    async badges() {
      return wait(BADGES)
    },
    async userBadges(userId) {
      return wait(db.user_badges.filter((b) => b.user_id === userId))
    },
    async leaderboard() {
      return wait(
        db.profiles
          .filter((p) => p.points > 0)
          .sort((a, b) => b.points - a.points)
          .slice(0, 20),
      )
    },

    resetDemo() {
      db = seed()
      save()
      setSession(null)
    },
  }
}

function resizeToDataUrl(file, max = 900) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale)
      c.height = Math.round(img.height * scale)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.78))
    }
    img.onerror = () => reject(new Error('Image illisible'))
    img.src = url
  })
}
