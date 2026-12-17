"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabaseCleePublique, supabaseUrl } from "./env";

export function creerClientNavigateur() {
  return createBrowserClient(supabaseUrl(), supabaseCleePublique());
}
