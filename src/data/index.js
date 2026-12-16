import { localAdapter } from './localAdapter.js'
import { supabaseAdapter, supabase } from './supabaseAdapter.js'

const wanted = String(import.meta.env.VITE_DATA_MODE || 'local').trim().toLowerCase()

if (wanted === 'supabase' && !supabase) {
  console.warn('[Harvesta] VITE_DATA_MODE=supabase but Supabase URL/key are missing. Falling back to local demo data.')
}

// Every page talks to `api`. Swap engines here, not in the pages.
export const api = wanted === 'supabase' && supabase ? supabaseAdapter : localAdapter
export const isLocalMode = api.mode === 'local'
