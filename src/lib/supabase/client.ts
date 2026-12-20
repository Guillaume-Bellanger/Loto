"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./types";
import { supabaseCleePublique, supabaseUrl } from "./env";

export function creerClientNavigateur() {
  return createBrowserClient<Database>(supabaseUrl(), supabaseCleePublique());
}
