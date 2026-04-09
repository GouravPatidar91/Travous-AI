import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Used securely on the backend (e.g., Webhooks) to bypass RLS for systemic logging
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

// Prevent the browser bundle from crashing when it evaluates the service key
export const supabaseServer = typeof window === 'undefined' 
  ? createClient(supabaseUrl, supabaseServiceKey) 
  : (null as any);

// Used on the frontend for secure Login / Signup flows
export const supabaseBrowser = createClient(supabaseUrl, supabaseAnonKey);
