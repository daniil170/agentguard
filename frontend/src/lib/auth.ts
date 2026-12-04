export interface AuthBoundaryStatus {
  configured: boolean;
  supabaseUrlSet: boolean;
  supabaseAnonKeySet: boolean;
  message: string;
}

export function getAuthBoundaryStatus(): AuthBoundaryStatus {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  const supabaseUrlSet = supabaseUrl.length > 0;
  const supabaseAnonKeySet = supabaseAnonKey.length > 0;
  const configured = supabaseUrlSet && supabaseAnonKeySet;

  return {
    configured,
    supabaseUrlSet,
    supabaseAnonKeySet,
    message: configured
      ? "Supabase Auth environment is configured. Sign in or attach a valid Bearer token."
      : "Supabase Auth is not configured (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY missing). Gateway calls without a valid Bearer token will return 401.",
  };
}
