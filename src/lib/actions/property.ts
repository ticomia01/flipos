"use server";
import { revalidatePath } from "next/cache";
import { QUICK_OBJ, type QuickInput } from "@/engine/quick";
import { UserError, type PropertyPatch, type Scenario } from "../backend/types";
import { cleanQuickInput } from "../backend/validate";
import { requireOrg } from "../session";

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    if (e instanceof UserError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Não foi possível salvar. Tente de novo." };
  }
}

export async function updatePropertyAction(id: string, patch: PropertyPatch) {
  const { backend } = await requireOrg();
  const r = await run(() => backend.updateProperty(id, patch));
  revalidatePath(`/imoveis/${id}`);
  revalidatePath("/imoveis");
  return r;
}

export async function saveScenarioAction(
  propId: string,
  s: { id?: string; name: string; input: QuickInput },
): Promise<ActionResult<Scenario>> {
  const { backend } = await requireOrg();
  return run(() => backend.saveScenario(propId, s));
}

export async function deleteScenarioAction(propId: string, id: string) {
  const { backend } = await requireOrg();
  return run(() => backend.deleteScenario(propId, id));
}

/** Calculadora avulsa → imóvel novo em análise, com o cenário como Base. */
export async function createFromCalcAction(
  raw: QuickInput,
): Promise<ActionResult<string>> {
  const { backend, org } = await requireOrg();
  const input = cleanQuickInput(raw);
  return run(async () => {
    const name =
      input.nome.trim() ||
      `${QUICK_OBJ[input.obj]} ${new Date().toLocaleDateString("pt-BR")}`;
    const p = await backend.createProperty(org.id, {
      name,
      kind: input.tipo === "casa" ? "casa" : "apartamento",
      objective: input.obj,
      modality: input.mod,
      uf: input.uf === "Outra" ? undefined : input.uf,
    });
    await backend.setPhase(p.id, "analise");
    await backend.updateProperty(p.id, { area: Number(input.area) || null });
    const [base] = await backend.listScenarios(p.id);
    await backend.saveScenario(p.id, { id: base.id, name: "Base", input });
    revalidatePath("/imoveis");
    revalidatePath("/painel");
    return p.id;
  });
}

export async function updateOrgParamsAction(
  patch: Record<string, number | string | null>,
) {
  const { backend, org } = await requireOrg();
  const r = await run(() => backend.updateOrgParams(org.id, patch));
  revalidatePath("/", "layout");
  return r;
}
