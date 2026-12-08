"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { parseBRL, num } from "@/engine/format";
import { updatePropertyAction } from "@/lib/actions/property";
import {
  KINDS,
  MODALITIES,
  OBJECTIVES,
  type Property,
  type PropertyPatch,
} from "@/lib/backend/types";

const opts = (o: Record<string, string>) =>
  Object.entries(o).map(([k, v]) => (
    <option key={k} value={k}>
      {v}
    </option>
  ));

/** Dados cadastrais do imóvel, todos editáveis. */
export function PropertyForm({
  p,
  canEdit,
}: {
  p: Property;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ error?: string; info?: string }>({});
  const [pending, start] = useTransition();
  const dis = !canEdit || pending;
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const s = (k: string) => String(f.get(k) ?? "");
        const areaTxt = s("area").trim();
        const area = areaTxt ? parseBRL(areaTxt) : null;
        if (areaTxt && area == null) return setMsg({ error: "Área inválida." });
        const patch: PropertyPatch = {
          name: s("name"),
          kind: s("kind") as Property["kind"],
          objective: s("objective") as Property["objective"],
          modality: s("modality") as Property["modality"],
          city: s("city"),
          uf: s("uf").toUpperCase(),
          address: s("address"),
          area,
          notes: s("notes"),
        };
        start(async () => {
          const r = await updatePropertyAction(p.id, patch);
          setMsg(r.ok ? { info: "Dados salvos." } : { error: r.error });
          if (r.ok) router.refresh();
        });
      }}
    >
      <div className="full">
        <label htmlFor="pf-name">Nome</label>
        <input
          id="pf-name"
          name="name"
          defaultValue={p.name}
          required
          maxLength={160}
          disabled={dis}
        />
      </div>
      <div>
        <label htmlFor="pf-kind">Tipo</label>
        <select id="pf-kind" name="kind" defaultValue={p.kind} disabled={dis}>
          {opts(KINDS)}
        </select>
      </div>
      <div>
        <label htmlFor="pf-obj">Objetivo</label>
        <select
          id="pf-obj"
          name="objective"
          defaultValue={p.objective}
          disabled={dis}
        >
          {opts(OBJECTIVES)}
        </select>
      </div>
      <div>
        <label htmlFor="pf-mod">Modalidade de compra</label>
        <select
          id="pf-mod"
          name="modality"
          defaultValue={p.modality}
          disabled={dis}
        >
          {opts(MODALITIES)}
        </select>
      </div>
      <div>
        <label htmlFor="pf-area">Área (m²)</label>
        <input
          id="pf-area"
          name="area"
          inputMode="decimal"
          defaultValue={
            p.area == null ? "" : num(p.area, Number.isInteger(p.area) ? 0 : 2)
          }
          disabled={dis}
        />
      </div>
      <div className="full">
        <label htmlFor="pf-address">Endereço</label>
        <input
          id="pf-address"
          name="address"
          defaultValue={p.address ?? ""}
          maxLength={200}
          disabled={dis}
        />
      </div>
      <div>
        <label htmlFor="pf-city">Cidade</label>
        <input
          id="pf-city"
          name="city"
          defaultValue={p.city ?? ""}
          disabled={dis}
        />
      </div>
      <div>
        <label htmlFor="pf-uf">UF</label>
        <input
          id="pf-uf"
          name="uf"
          defaultValue={p.uf ?? ""}
          maxLength={2}
          disabled={dis}
        />
      </div>
      <div className="full">
        <label htmlFor="pf-notes">Anotações</label>
        <textarea
          id="pf-notes"
          name="notes"
          rows={3}
          defaultValue={p.notes}
          disabled={dis}
        />
      </div>
      {canEdit ? (
        <div className="full acts" style={{ gap: 12 }}>
          <button className="btn" type="submit" disabled={pending}>
            Salvar dados
          </button>
          {msg.error ? (
            <p className="alert" role="alert">
              {msg.error}
            </p>
          ) : msg.info ? (
            <p className="fine" role="status" style={{ margin: 0 }}>
              {msg.info}
            </p>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
