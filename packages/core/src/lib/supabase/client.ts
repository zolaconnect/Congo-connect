"use client";
import { createBrowserClient } from "@supabase/ssr";
import { anonOrPlaceholder, urlOrPlaceholder } from "./env";
import { authCookieOptions } from "./cookies";

export function createClient() {
  return createBrowserClient(urlOrPlaceholder(), anonOrPlaceholder(), { cookieOptions: authCookieOptions() });
}
