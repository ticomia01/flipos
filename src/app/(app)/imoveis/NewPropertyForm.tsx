"use client";
import { useActionState } from "react";
import { createPropertyAction } from "@/lib/actions/app";
import type { FormState } from "@/lib/actions/auth";
import { KINDS, MODALITIES, OBJECTIVES } from "@/lib/backend/types";

const opts = (o: Record<string, string>) =>
  Object.entries(o).map(([k, v]) => (
    <option key={k} value={k}>
      {v}
    </option>
  ));

export function NewPropertyForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(
    createPropertyAction,
    {},
  );
  return (
    <form action={action} className="form">
      <div className="full">
        <label htmlFor="p-name">Nome ou endereço</label>
        <input
          id="p-name"
          name="name"
          placeholder="Ex.: Apto 402, SQN 710"
          required
          maxLength={160}
        />
      </div>
      <div>
        <label htmlFor="p-kind">Tipo</label>
        <select id="p-kind" name="kind" defaultValue="apartamento">
          {opts(KINDS)}
        </select>
      </div>
      <div>
        <label htmlFor="p-obj">Objetivo</label>
        <select id="p-obj" name="objective" defaultValue="flip">
          {opts(OBJECTIVES)}
        </select>
      </div>
      <div>
        <label htmlFor="p-mod">Modalidade de compra</label>
        <select id="p-mod" name="modality" defaultValue="mercado">
          {opts(MODALITIES)}
        </select>
      </div>
      <div>
        <label htmlFor="p-city">Cidade</label>
        <input id="p-city" name="city" placeholder="Brasília" />
      </div>
      <div>
        <label htmlFor="p-uf">UF</label>
        <input id="p-uf" name="uf" placeholder="DF" maxLength={2} />
      </div>
      <div className="full acts">
        <button className="btn" type="submit" disabled={pending}>
          Cadastrar imóvel
        </button>
      </div>
      {state.error ? (
        <p className="alert full" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.info ? (
        <p className="sub full" role="status">
          {state.info}
        </p>
      ) : null}
    </form>
  );
}
