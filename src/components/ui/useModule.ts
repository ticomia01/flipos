"use client";
import { useState, useTransition } from "react";
import { saveModuleAction } from "@/lib/actions/modules";
import type { ModuleData, ModuleKey } from "@/lib/backend/types";

/**
 * Estado de um módulo do imóvel no navegador: rascunho, "sujo", salvar e desfazer.
 * O servidor limpa e grava o módulo inteiro.
 */
export function useModule<K extends ModuleKey>(
  propId: string,
  key: K,
  initial: ModuleData[K],
) {
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [msg, setMsg] = useState<{ error?: string; info?: string }>({});
  const [pending, start] = useTransition();
  const dirty = draft !== saved;
  const update = (fn: (d: ModuleData[K]) => ModuleData[K]) => {
    setDraft((d) => fn(d));
    setMsg({});
  };
  const save = () =>
    start(async () => {
      const r = await saveModuleAction(propId, key, draft);
      if (!r.ok) return setMsg({ error: r.error });
      setSaved(draft);
      setMsg({ info: "Salvo." });
    });
  const undo = () => {
    setDraft(saved);
    setMsg({});
  };
  return { draft, update, dirty, pending, save, undo, msg };
}
