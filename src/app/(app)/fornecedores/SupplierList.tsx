"use client";
import { useState, useTransition } from "react";
import {
  deleteSupplierAction,
  saveSupplierAction,
} from "@/lib/actions/modules";
import {
  SUPPLIER_CATS,
  type Supplier,
  type SupplierCat,
} from "@/modules/obra/suppliers";

const EMPTY: Partial<Supplier> = {
  name: "",
  cat: "material",
  doc: "",
  phone: "",
  email: "",
  notes: "",
};

/** Lista de fornecedores com busca, cadastro e edição no mesmo formulário. */
export function SupplierList({
  initial,
  canEdit,
}: {
  initial: Supplier[];
  canEdit: boolean;
}) {
  const [list, setList] = useState(initial);
  const [form, setForm] = useState<Partial<Supplier>>(EMPTY);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<{ error?: string; info?: string }>({});
  const [pending, start] = useTransition();
  const f = (k: keyof Supplier) => ({
    value: String(form[k] ?? ""),
    disabled: !canEdit,
    onChange: (e: { target: { value: string } }) =>
      setForm((x) => ({ ...x, [k]: e.target.value })),
  });
  const term = q.trim().toLowerCase();
  const shown = list.filter(
    (s) =>
      !term ||
      [s.name, s.doc, s.phone, s.email, SUPPLIER_CATS[s.cat]].some((v) =>
        v.toLowerCase().includes(term),
      ),
  );

  return (
    <div>
      {canEdit ? (
        <section className="sec" style={{ marginBottom: 36 }}>
          <h2>{form.id ? "Editar fornecedor" : "Novo fornecedor"}</h2>
          <form
            className="form"
            style={{ marginTop: 14 }}
            onSubmit={(e) => {
              e.preventDefault();
              start(async () => {
                const r = await saveSupplierAction(form);
                if (!r.ok) return setMsg({ error: r.error });
                setList((xs) =>
                  (xs.some((x) => x.id === r.data.id)
                    ? xs.map((x) => (x.id === r.data.id ? r.data : x))
                    : [...xs, r.data]
                  ).sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
                );
                setForm(EMPTY);
                setMsg({ info: `"${r.data.name}" salvo.` });
              });
            }}
          >
            <div>
              <label htmlFor="sp-name">Nome</label>
              <input id="sp-name" required maxLength={120} {...f("name")} />
            </div>
            <div>
              <label htmlFor="sp-cat">Categoria</label>
              <select
                id="sp-cat"
                value={form.cat}
                disabled={!canEdit}
                onChange={(e) =>
                  setForm((x) => ({ ...x, cat: e.target.value as SupplierCat }))
                }
              >
                {Object.entries(SUPPLIER_CATS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sp-doc">CNPJ ou CPF</label>
              <input id="sp-doc" maxLength={30} {...f("doc")} />
            </div>
            <div>
              <label htmlFor="sp-phone">Telefone</label>
              <input id="sp-phone" type="tel" maxLength={40} {...f("phone")} />
            </div>
            <div>
              <label htmlFor="sp-email">E-mail</label>
              <input
                id="sp-email"
                type="email"
                maxLength={120}
                {...f("email")}
              />
            </div>
            <div className="full">
              <label htmlFor="sp-notes">Observações</label>
              <textarea id="sp-notes" rows={2} {...f("notes")} />
            </div>
            <div className="full acts" style={{ gap: 10 }}>
              <button className="btn" type="submit" disabled={pending}>
                {form.id ? "Salvar alterações" : "Cadastrar fornecedor"}
              </button>
              {form.id ? (
                <button
                  className="ghost"
                  type="button"
                  onClick={() => setForm(EMPTY)}
                >
                  Cancelar edição
                </button>
              ) : null}
            </div>
            {msg.error ? (
              <p className="alert full" role="alert">
                {msg.error}
              </p>
            ) : msg.info ? (
              <p className="sub full" role="status">
                {msg.info}
              </p>
            ) : null}
          </form>
        </section>
      ) : null}

      <div className="form" style={{ marginBottom: 14 }}>
        <div>
          <label htmlFor="sp-q">Buscar</label>
          <input
            id="sp-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Nome, documento, telefone…"
          />
        </div>
      </div>
      {shown.length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Fornecedor</th>
                <th>Categoria</th>
                <th>Documento</th>
                <th>Contato</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {shown.map((s) => (
                <tr key={s.id}>
                  <td className="w" style={{ fontWeight: 600 }}>
                    {s.name}
                  </td>
                  <td>{SUPPLIER_CATS[s.cat]}</td>
                  <td>{s.doc}</td>
                  <td>{[s.phone, s.email].filter(Boolean).join(" · ")}</td>
                  <td>
                    {canEdit ? (
                      <span className="acts" style={{ gap: 6 }}>
                        <button
                          className="mini"
                          type="button"
                          onClick={() => setForm(s)}
                        >
                          Editar
                        </button>
                        <button
                          className="mini d"
                          type="button"
                          disabled={pending}
                          onClick={() =>
                            start(async () => {
                              const r = await deleteSupplierAction(s.id);
                              if (!r.ok) return setMsg({ error: r.error });
                              setList((xs) => xs.filter((x) => x.id !== s.id));
                              setMsg({ info: `"${s.name}" excluído.` });
                            })
                          }
                        >
                          Excluir
                        </button>
                      </span>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="c">
          {list.length
            ? "Nenhum fornecedor com essa busca."
            : "Nenhum fornecedor cadastrado."}
        </p>
      )}
    </div>
  );
}
