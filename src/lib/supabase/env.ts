export const INTERNAL_AUTH_DOMAIN = "account.huutam.invalid";

export function getSupabasePublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) return null;

  return { url, anonKey };
}

export function usernameToInternalEmail(username: string) {
  return `${username.trim().toLowerCase()}@${INTERNAL_AUTH_DOMAIN}`;
}
