// Where the Replan API lives. NEXT_PUBLIC_ variables are inlined into the
// browser bundle at build time, so this must be referenced literally (not via
// process.env[name]) for Next to replace it.
export const API_ORIGIN = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

// Every API route lives under this prefix; /health is the one exception.
export const API_BASE = `${API_ORIGIN}/api/v1`;
