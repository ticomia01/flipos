"use server";
import { revalidatePath } from "next/cache";
import {
  UserError,
  type ModuleData,
  type ModuleKey,
  type Supplier,
} from "../backend/types";
import { isModuleKey } from "../backend/validate";
import { requireOrg } from "../session";
import type { ActionResult } from "./property";

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    if (e instanceof UserError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Não foi possível salvar. Tente de novo." };
  }
}

/** Grava um módulo inteiro do imóvel (Avaliar ou Obra). */
export async function saveModuleAction<K extends ModuleKey>(
  propId: string,
  key: K,
  data: ModuleData[K],
): Promise<ActionResult<undefined>> {
  const { backend } = await requireOrg();
  const r = await run(async () => {
    if (!isModuleKey(key)) throw new UserError("Módulo desconhecido.");
    await backend.saveModule(propId, key, data);
    return undefined;
  });
  revalidatePath(`/imoveis/${propId}`, "layout");
  return r;
}

export async function saveSupplierAction(
  s: Partial<Supplier>,
): Promise<ActionResult<Supplier>> {
  const { backend, org } = await requireOrg();
  const r = await run(() => backend.saveSupplier(org.id, s));
  revalidatePath("/fornecedores");
  return r;
}

export async function deleteSupplierAction(id: string) {
  const { backend, org } = await requireOrg();
  const r = await run(() => backend.deleteSupplier(org.id, id));
  revalidatePath("/fornecedores");
  return r;
}
