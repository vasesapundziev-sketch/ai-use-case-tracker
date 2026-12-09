import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Недостасуваат VITE_SUPABASE_URL и/или VITE_SUPABASE_ANON_KEY. Копирај .env.example во .env.local и пополни ги.',
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
