"use client";
import { useActionState } from "react";
import { createOrgAction } from "@/lib/actions/app";
import type { FormState } from "@/lib/actions/auth";

export function OrgForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(
    createOrgAction,
    {},
  );
  return (
    <form action={action} className="form" style={{ maxWidth: 520 }}>
      <div className="full">
        <label htmlFor="org-name">Nome da conta (você ou sua empresa)</label>
        <input
          id="org-name"
          name="name"
          placeholder="Ex.: Turchi Investimentos"
          required
          maxLength={120}
        />
      </div>
      <div className="full acts">
        <button className="btn" type="submit" disabled={pending}>
          Criar conta
        </button>
      </div>
      {state.error ? (
        <p className="alert full" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
