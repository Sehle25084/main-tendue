import { createClient } from '@supabase/supabase-js'

export function createSupabaseBackend(url, anonKey) {
  const sb = createClient(url, anonKey)

  const check = ({ data, error }) => {
    if (error) throw new Error(error.message)
    return data
  }

  const INI = '*, organizer:profiles!initiatives_organizer_id_fkey(id, full_name, avatar_url, trust_level)'

  return {
    mode: 'supabase',

    async getUser() {
      const { data } = await sb.auth.getSession()
      return data.session?.user ?? null
    },
    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange((_e, session) => cb(session?.user ?? null))
      return () => data.subscription.unsubscribe()
    },
    async signUp({ email, password, full_name }) {
      const data = check(await sb.auth.signUp({ email, password, options: { data: { full_name } } }))
      if (!data.session) throw new Error('Compte créé. Confirmez votre e-mail puis connectez-vous.')
      return data.user
    },
    async signIn({ email, password }) {
      return check(await sb.auth.signInWithPassword({ email, password })).user
    },
    async signOut() {
      await sb.auth.signOut()
    },

    async getProfile(id) {
      return check(await sb.from('profiles').select('*').eq('id', id).maybeSingle())
    },
    async updateProfile(id, patch) {
      return check(await sb.from('profiles').update(patch).eq('id', id).select().single())
    },

    async stats() {
      const [ini, vol, val] = await Promise.all([
        sb.from('initiatives').select('id', { count: 'exact', head: true }),
        sb.from('profiles').select('id', { count: 'exact', head: true }),
        sb.from('profiles').select('validated_count'),
      ])
      return {
        initiatives: ini.count ?? 0,
        members: vol.count ?? 0,
        validated: (val.data ?? []).reduce((s, p) => s + p.validated_count, 0),
      }
    },

    async listInitiatives({ search = '', category = '', limit, when = 'upcoming' } = {}) {
      const now = new Date().toISOString()
      let q = sb.from('initiatives').select(INI)
      q = when === 'past' ? q.lt('date', now).order('date', { ascending: false }) : q.gte('date', now).order('date', { ascending: true })
      if (category) q = q.eq('category', category)
      if (search) q = q.or(`title.ilike.%${search}%,location.ilike.%${search}%`)
      if (limit) q = q.limit(limit)
      return check(await q)
    },
    async getInitiative(id) {
      return check(await sb.from('initiatives').select(INI).eq('id', id).maybeSingle())
    },
    async createInitiative(input) {
      const { data: u } = await sb.auth.getUser()
      return check(await sb.from('initiatives').insert({ ...input, organizer_id: u.user.id }).select().single())
    },
    async addPhoto(id, url, kind = 'after') {
      const col = kind === 'before' ? 'before_photos' : 'result_photos'
      const ini = await this.getInitiative(id)
      return check(await sb.from('initiatives').update({ [col]: [...(ini[col] ?? []), url] }).eq('id', id).select().single())
    },
    async uploadImage(file) {
      const { data: u } = await sb.auth.getUser()
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
      const path = `${u.user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
      check(await sb.storage.from('images').upload(path, file, { contentType: file.type }))
      return sb.storage.from('images').getPublicUrl(path).data.publicUrl
    },

    async joinInitiative(id) {
      return check(await sb.rpc('join_initiative', { p_initiative: id }))
    },
    async myRegistration(initiativeId, userId) {
      return check(
        await sb.from('registrations').select('*').eq('initiative_id', initiativeId).eq('user_id', userId).maybeSingle(),
      )
    },
    async listRegistrations(initiativeId) {
      return check(
        await sb
          .from('registrations')
          .select('*, user:profiles(id, full_name, avatar_url, points)')
          .eq('initiative_id', initiativeId)
          .order('created_at'),
      )
    },
    async reviewRegistration(regId, action) {
      return check(await sb.rpc('review_registration', { p_registration: regId, p_action: action }))
    },
    async userRegistrations(userId) {
      return check(
        await sb
          .from('registrations')
          .select('*, initiative:initiatives(id, title, date, location, category, image_url)')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
      )
    },
    async organizedInitiatives(userId) {
      return check(await sb.from('initiatives').select(INI).eq('organizer_id', userId).order('date'))
    },

    async badges() {
      return check(await sb.from('badges').select('*').order('threshold'))
    },
    async userBadges(userId) {
      return check(await sb.from('user_badges').select('badge_id, earned_at').eq('user_id', userId))
    },
    async leaderboard() {
      return check(
        await sb
          .from('profiles')
          .select('id, full_name, avatar_url, points, validated_count')
          .gt('points', 0)
          .order('points', { ascending: false })
          .limit(20),
      )
    },
  }
}
