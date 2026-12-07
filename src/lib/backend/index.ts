import "server-only";
import { cookies } from "next/headers";
import { createSupabaseServer } from "../supabase/server";
import { supabaseEnabled } from "../supabase/env";
import { memoryBackend } from "./memory";
import { supabaseBackend } from "./supabase";
import type { Backend } from "./types";

export const DEMO_COOKIE = "flipos_demo_email";
export const ORG_COOKIE = "flipos_org";

export async function getBackend(): Promise<Backend> {
  if (supabaseEnabled()) return supabaseBackend(await createSupabaseServer());
  const c = await cookies();
  return memoryBackend(c.get(DEMO_COOKIE)?.value ?? null);
}
