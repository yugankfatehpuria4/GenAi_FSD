// Trailing slashes are stripped so a VITE_API_URL like "https://api.onrender.com/"
// can't produce a double-slash request path ("//api/auth/get-me").
export const API_ORIGIN = (import.meta.env.VITE_API_URL || "http://localhost:3000")
    .trim()
    .replace(/\/+$/, "");
