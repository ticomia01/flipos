"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ORG_COOKIE } from "../backend";
import {
  KINDS,
  MODALITIES,
  OBJECTIVES,
  PHASES,
  UserError,
  type Kind,
  type ModalityKey,
  type ObjectiveKey,
  type Phase,
} from "../backend/types";
import { requireOrg, requireSession } from "../session";
import type { FormState } from "./auth";

const pick = <T extends string>(
  v: FormDataEntryValue | null,
  allowed: Record<T, string>,
  def: T,
): T => (typeof v === "string" && v in allowed ? (v as T) : def);

const userMessage = (e: unknown) =>
  e instanceof UserError
    ? e.message
    : "Não foi possível salvar. Tente de novo.";

export async function createOrgAction(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { backend } = await requireSession();
  const name = String(form.get("name") ?? "").trim();
  if (!name) return { error: "Dê um nome para a conta." };
  let id: string;
  try {
    id = await backend.createOrg(name);
  } catch (e) {
    return { error: userMessage(e) };
  }
  (await cookies()).set(ORG_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  redirect("/painel");
}

export async function createPropertyAction(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { backend, org } = await requireOrg();
  const name = String(form.get("name") ?? "").trim();
  if (!name) return { error: "Dê um nome para o imóvel." };
  try {
    await backend.createProperty(org.id, {
      name,
      kind: pick<Kind>(form.get("kind"), KINDS, "apartamento"),
      objective: pick<ObjectiveKey>(form.get("objective"), OBJECTIVES, "flip"),
      modality: pick<ModalityKey>(form.get("modality"), MODALITIES, "mercado"),
      city: String(form.get("city") ?? "").trim() || undefined,
      uf: String(form.get("uf") ?? "").trim() || undefined,
    });
  } catch (e) {
    return { error: userMessage(e) };
  }
  revalidatePath("/imoveis");
  revalidatePath("/painel");
  return { info: `"${name}" cadastrado.` };
}

export async function setPhaseAction(
  id: string,
  phase: string,
): Promise<FormState> {
  const { backend } = await requireOrg();
  try {
    await backend.setPhase(id, pick<Phase>(phase, PHASES, "oportunidade"));
  } catch (e) {
    return { error: userMessage(e) };
  }
  revalidatePath("/imoveis");
  revalidatePath("/painel");
  return {};
}
