export function supabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
export function publicConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase is not configured.");
  return { url, key };
}
export function appOrigin() {
  const value =
    process.env.APP_BASE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
      : "http://127.0.0.1:3000");
  return new URL(value).origin;
}

export function demoMode() {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.PORTAL_DEMO === "yes" &&
    /^http:\/\/127\.0\.0\.1:\d+$/.test(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    )
  );
}
