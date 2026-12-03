import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// VITE_* values are compiled into the browser bundle at build time. Cloudflare
// Pages runtime variables do not automatically become Vite build variables,
// so keep the public project configuration as a safe production fallback.
const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
  'https://dqzjhjpgiboomosottkf.supabase.co';
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRxempoanBnaWJvb21vc290dGtmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyNzkxNDgsImV4cCI6MjExMTg1NTE0OH0.eMEeSRZe4iXzqF8RTJ3qBQrBYra4IH2rcuPjW5gIPVk';

const isConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  !supabaseUrl.includes('your-project.supabase.co') &&
  !supabaseAnonKey.includes('your-anon-key-here');

export const supabase: SupabaseClient | null = isConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
