import { createClient } from "@supabase/supabase-js";
import axios from "axios";
const {
  VITE_SUPABASE_URL: url,
  VITE_SUPABASE_KEY: key,
  VITE_API_URL,
} = import.meta.env;
export const auth =
  url && key
    ? createClient(url, key, {
        auth: {
          flowType: "pkce",
          detectSessionInUrl: true,
          persistSession: true,
          autoRefreshToken: true,
        },
      }).auth
    : null;
export const api = axios.create({
  baseURL: (VITE_API_URL || "") + "/api/v1",
  timeout: 90000,
});
api.interceptors.request.use(async (c) => {
  const token = (await auth?.getSession())?.data.session?.access_token;
  if (token) c.headers.Authorization = "Bearer " + token;
  return c;
});
export const reason = (e: unknown) =>
  axios.isAxiosError(e)
    ? e.response?.data?.error ||
      "Service unavailable or request rejected (" +
        (e.response?.status || "connection") +
        "). Check your inputs and retry."
    : String(e);
