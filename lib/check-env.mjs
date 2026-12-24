/**
 * Everything named NEXT_PUBLIC_ is sent to the browser. This stops the site from starting when
 * a password or secret key lands there, and from being built for real with sample prices.
 * Messages never repeat the value itself.
 * @param {Record<string, string | undefined>} env
 * @param {boolean} building
 */
export function checkEnv(env, building) {
  const url = env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
  if (url) {
    const u = URL.canParse(url) ? new URL(url) : null;
    const local = u?.protocol === "http:" && ["localhost", "127.0.0.1"].includes(u.hostname);
    if (!u || !(u.protocol === "https:" || local) || u.username || u.password || u.pathname !== "/")
      throw new Error("NEXT_PUBLIC_SUPABASE_URL must be the Project URL, like https://abcd.supabase.co. Never put the postgresql:// connection string here: it contains your password.");
  }
  for (const [name, value] of Object.entries(env)) {
    if (!name.startsWith("NEXT_PUBLIC_") || !value) continue;
    const role = value.startsWith("eyJ") ? Buffer.from(value.split(".")[1] ?? "", "base64url").toString() : "";
    if (value.startsWith("sb_secret_") || value.startsWith("postgres") || role.includes("service_role"))
      throw new Error(`${name} holds a secret. Use the publishable key, and replace the secret in Supabase.`);
  }
  if (!!url !== !!key)
    throw new Error("Set both NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, or neither.");
  if (building && !url && env.ALLOW_DEMO !== "1")
    throw new Error("Supabase is not configured, so this build would show made-up prices. Set the two NEXT_PUBLIC_SUPABASE_ values, or ALLOW_DEMO=1 if you really want the sample site.");
}
