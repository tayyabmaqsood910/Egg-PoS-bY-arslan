import { createClient } from '@supabase/supabase-js';

const PLACEHOLDER_URL = 'xyzcompany';
const PLACEHOLDER_KEY = '...';

const fromEnv = () => ({
  supabaseUrl: String(import.meta.env?.VITE_SUPABASE_URL || '').trim(),
  supabaseAnonKey: String(import.meta.env?.VITE_SUPABASE_ANON_KEY || '').trim(),
});

const looksConfigured = (cfg) => {
  const url = String(cfg?.supabaseUrl || '').trim();
  const key = String(cfg?.supabaseAnonKey || '').trim();
  return (
    Boolean(url) &&
    !url.includes(PLACEHOLDER_URL) &&
    /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url.replace(/\/$/, '')) &&
    Boolean(key) &&
    key.length > 40 &&
    !key.includes(PLACEHOLDER_KEY)
  );
};

const getStoredConfig = () => {
  const env = fromEnv();
  try {
    const raw = localStorage.getItem('eggledger_supabase_config');
    if (raw) {
      const stored = JSON.parse(raw);
      const merged = {
        supabaseUrl: String(stored.supabaseUrl || env.supabaseUrl || '').trim(),
        supabaseAnonKey: String(stored.supabaseAnonKey || env.supabaseAnonKey || '').trim(),
      };
      if (looksConfigured(merged)) return merged;
    }
  } catch (e) {
    // ignore
  }
  return {
    supabaseUrl: env.supabaseUrl || 'https://xyzcompany.supabase.co',
    supabaseAnonKey: env.supabaseAnonKey || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  };
};

let currentConfig = getStoredConfig();

export const isSupabaseConfigured = () => looksConfigured(currentConfig);

export const getSupabaseConfig = () => currentConfig;

let supabaseInstance = null;

const reinitSupabaseClient = () => {
  supabaseInstance = null;
  if (!isSupabaseConfigured()) return null;
  try {
    const url = currentConfig.supabaseUrl.replace(/\/$/, '');
    supabaseInstance = createClient(url, currentConfig.supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    return supabaseInstance;
  } catch (err) {
    console.warn('Could not initialize live Supabase client:', err);
    supabaseInstance = null;
    return null;
  }
};

export const saveSupabaseConfig = (url, anonKey) => {
  currentConfig = {
    supabaseUrl: String(url || '').trim(),
    supabaseAnonKey: String(anonKey || '').trim(),
  };
  try {
    localStorage.setItem('eggledger_supabase_config', JSON.stringify(currentConfig));
  } catch (e) {
    console.error('Failed to store Supabase config', e);
  }
  return reinitSupabaseClient();
};

export const getSupabaseClient = () => {
  if (supabaseInstance) return supabaseInstance;
  return reinitSupabaseClient();
};

reinitSupabaseClient();

export const supabase = new Proxy({}, {
  get: (_target, prop) => {
    const client = getSupabaseClient();
    if (!client) return undefined;
    const value = client[prop];
    return typeof value === 'function' ? value.bind(client) : value;
  },
});

export const subscribeToTable = (tableName, onPayload) => {
  const client = getSupabaseClient();
  if (!client) return null;
  const channel = client
    .channel(`public:${tableName}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: tableName },
      (payload) => {
        onPayload(payload);
      }
    )
    .subscribe();

  return () => {
    client.removeChannel(channel);
  };
};
