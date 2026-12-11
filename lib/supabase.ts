import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export interface UserRow {
  id: string;
  name: string;
}

export interface DocumentRow {
  id: string;
  title: string;
  content: unknown;
  owner_id: string;
  created_at: string;
  updated_at: string;
}

export interface ShareRow {
  id: string;
  document_id: string;
  shared_with_user: string;
  created_at: string;
}

export function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) return err.message;
  if (
    typeof err === "object" &&
    err !== null &&
    "message" in err &&
    typeof (err as { message: unknown }).message === "string"
  ) {
    const { message, code, hint } = err as {
      message: string;
      code?: string;
      hint?: string;
    };
    const parts = [message];
    if (code) parts.push(`(${code})`);
    if (hint) parts.push(`Hint: ${hint}`);
    return parts.join(" ");
  }
  return fallback;
}

export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local"
    );
  }

  return createSupabaseClient(supabaseUrl, supabaseAnonKey);
}
