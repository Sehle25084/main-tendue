import { createSupabaseBackend } from './supabaseBackend'
import { createDemoBackend } from './demoBackend'

// Public project settings. The anon key is meant for browsers: Row Level Security
// protects the data. The secret service_role key is never used in the frontend.
const PUBLIC_URL = 'https://llyjjnqadpaiiroxqkns.supabase.co'
const PUBLIC_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxseWpqbnFhZHBhaWlyb3hxa25zIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5MDA3NTMsImV4cCI6MjExMjQ3Njc1M30.Sj3aPqRDjRjle44oI_X5AMlsW1ydzonqtMqf0Y0INLw'

const env = import.meta.env
const validKey = (k) => typeof k === 'string' && /^(eyJ|sb_publishable_)/.test(k)
const demo = env.VITE_DEMO === '1'
const url = env.VITE_SUPABASE_URL?.startsWith('https://') ? env.VITE_SUPABASE_URL : PUBLIC_URL
const key = validKey(env.VITE_SUPABASE_ANON_KEY) ? env.VITE_SUPABASE_ANON_KEY : PUBLIC_ANON_KEY

// Supabase by default; VITE_DEMO=1 runs a clearly-labelled local demo instead.
export const api = demo ? createDemoBackend() : createSupabaseBackend(url, key)
export const isDemo = api.mode === 'demo'
