import { createSupabaseBackend } from './supabaseBackend'
import { createDemoBackend } from './demoBackend'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

// Supabase when configured, otherwise a clearly-labelled local demo.
export const api = url && key ? createSupabaseBackend(url, key) : createDemoBackend()
export const isDemo = api.mode === 'demo'
