import type { SupabaseClient } from "@supabase/supabase-js";
import { friendlyDbError } from "../errors";
import { UserError, type Backend, type Org, type Property } from "./types";

const fail = (e: { message?: string; code?: string } | null) => {
  if (e) throw new UserError(friendlyDbError(e));
};

export function supabaseBackend(sb: SupabaseClient): Backend {
  return {
    mode: "supabase",
    async getUser() {
      const { data } = await sb.auth.getUser();
      const u = data.user;
      if (!u) return null;
      return {
        id: u.id,
        email: u.email ?? null,
        name:
          (u.user_metadata?.full_name as string) ||
          (u.email ?? "").split("@")[0],
      };
    },
    async myOrgs() {
      const { data: auth } = await sb.auth.getUser();
      const { data, error } = await sb
        .from("org_members")
        .select("role, orgs(id, name, plan)")
        .eq("user_id", auth.user?.id ?? "");
      fail(error);
      return (data ?? []).flatMap((r) => {
        const o = r.orgs as unknown as {
          id: string;
          name: string;
          plan: "free" | "pro";
        } | null;
        return o ? [{ ...o, role: r.role as string } satisfies Org] : [];
      });
    },
    async createOrg(name) {
      const { data, error } = await sb.rpc("create_org", { p_name: name });
      fail(error);
      return data as string;
    },
    async listProperties(orgId) {
      const { data, error } = await sb
        .from("properties")
        .select(
          "id, org_id, name, kind, city, uf, objective, modality, phase, created_at",
        )
        .eq("org_id", orgId)
        .order("created_at", { ascending: false });
      fail(error);
      return (data ?? []) as Property[];
    },
    async createProperty(orgId, input) {
      const { data, error } = await sb
        .from("properties")
        .insert({ org_id: orgId, ...input })
        .select(
          "id, org_id, name, kind, city, uf, objective, modality, phase, created_at",
        )
        .single();
      fail(error);
      return data as Property;
    },
    async setPhase(id, phase) {
      const { error } = await sb
        .from("properties")
        .update({ phase })
        .eq("id", id);
      fail(error);
    },
  };
}
