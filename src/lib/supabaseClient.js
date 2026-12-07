import { createClient } from "@supabase/supabase-js";

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

// True only when both values exist in your environment variables
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

// sessionStorage keeps the login while the TAB is open (a refresh is fine),
// and forgets it when the tab is closed.
function getTabStorage() {
  try {
    const storage = window.sessionStorage;
    storage.setItem("__tasklulu_test", "1");
    storage.removeItem("__tasklulu_test");
    return storage;
  } catch {
    return undefined; // sessionStorage blocked: fall back to the library default
  }
}

// Earlier versions kept the login in localStorage, which survives closing the tab.
// Remove it once so nobody stays signed in by accident.
function removeOldPersistentLogin() {
  try {
    Object.keys(window.localStorage)
      .filter((key) => key.startsWith("sb-") && key.includes("-auth-token"))
      .forEach((key) => window.localStorage.removeItem(key));
  } catch {
    /* ignore */
  }
}

if (typeof window !== "undefined") removeOldPersistentLogin();

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        storage: typeof window !== "undefined" ? getTabStorage() : undefined,
        persistSession: true, // kept in sessionStorage, so it lasts as long as the tab
        autoRefreshToken: true,
        detectSessionInUrl: true, // email-confirmation and recovery links still work
      },
    })
  : null;