
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
    console.warn("Supabase credentials missing. Data persistence will be unavailable.");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Utility type for the database schema (could be auto-generated in a real project)
export type Tables = {
    associations: any;
    products: any;
    announcements: any;
    registrations: any;
    shops: any;
};
