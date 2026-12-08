"use client";
import Link from "next/link";
import { paidRatio } from "@/engine/budget";
import { brl, fmtDate } from "@/engine/format";
import type { Installment, Invoice } from "@/engine/types";
import { INVOICE_KINDS, PAY_METHODS } from "@/modules/obra";
import { MoneyInput } from "@/components/ui/MoneyInput";
import { newId, patchById, todayLocal, type TabProps } from "./shared";

/**
 * Notas, recibos e parcelas. O valor da nota é rateado entre itens do orçamento
 * (vira "comprometido"); as parcelas pagas viram "pago".
 */
export function InvoicesTab({ o, set, ro, pc, suppliers }: TabProps) {
  const inv = (id: string, patch: Partial<Invoice>) =>
    set((x) => ({ ...x, invoices: patchById(x.invoices, id, patch) }));
  const inst = (iv: Invoice, iid: string, patch: Partial<Installment>) =>
    inv(iv.id, { inst: patchById(iv.inst ?? [], iid, patch) });
  const addInvoice = () =>
    set((x) => ({
      ...x,
      invoices: [
        {
          id: newId(),
          date: todayLocal(),
          kind: "Nota fiscal",
          total: 0,
          emitName: "",
          inst: [
            {
              id: newId(),
              due: todayLocal(),
              v: 0,
              paid: false,
              method: "Pix",
            },
          ],
          alloc: [],
        },
        ...x.invoices,
      ],
    }));
  const items = pc.items.map((x) => ({
    id: x.it.id,
    label: `${x.c.room?.name ?? "Geral"} · ${x.it.desc}`,
  }));
  const supName = (id?: string) => suppliers.find((s) => s.id === id)?.name;

  return (
    <div>
      <div className="kpis" style={{ marginBottom: 24 }}>
        <div className="kpi">
          <p>LANÇADO</p>
          <div className="v">
            {brl(o.invoices.reduce((a, i) => a + (Number(i.total) || 0), 0))}
          </div>
          <small>{o.invoices.length} documento(s)</small>
        </div>
        <div className="kpi">
          <p>PAGO</p>
          <div className="v">
            {brl(pc.inst.filter((i) => i.paid).reduce((a, i) => a + i.v, 0))}
          </div>
          <small> </small>
        </div>
        <div className="kpi">
          <p>A PAGAR</p>
          <div className="v">
            {brl(pc.openInst.reduce((a, i) => a + i.v, 0))}
          </div>
          <small>{pc.openInst.length} parcela(s)</small>
        </div>
        <div className="kpi">
          <p>VENCIDO</p>
          <div className={`v ${pc.overdue.length ? "lo" : ""}`}>
            {brl(pc.overdue.reduce((a, i) => a + i.v, 0))}
          </div>
          <small>{pc.overdue.length} parcela(s)</small>
        </div>
      </div>
      {!ro ? (
        <div
          className="acts"
          style={{ gap: 10, marginBottom: 20, flexWrap: "wrap" }}
        >
          <button className="btn" type="button" onClick={addInvoice}>
            Lançar nota ou recibo
          </button>
          <span className="fine">
            Fornecedores vêm do{" "}
            <Link href="/fornecedores">cadastro da conta</Link>.
          </span>
        </div>
      ) : null}
      {!o.invoices.length ? <p className="c">Nenhuma nota lançada.</p> : null}
      {o.invoices.map((iv) => {
        const allocSum = (iv.alloc ?? []).reduce(
          (a, x) => a + (Number(x.v) || 0),
          0,
        );
        const instSum = (iv.inst ?? []).reduce(
          (a, x) => a + (Number(x.v) || 0),
          0,
        );
        return (
          <section className="sec" key={iv.id} style={{ marginBottom: 28 }}>
            <header>
              <h2 style={{ fontSize: 16 }}>
                {supName(iv.supId) || iv.emitName || "Sem fornecedor"} ·{" "}
                {brl(Number(iv.total) || 0)}
              </h2>
              <span>
                {iv.kind} · {fmtDate(iv.date)} ·{" "}
                {Math.round(paidRatio(iv) * 100)}% pago
                {!ro ? (
                  <>
                    {" · "}
                    <button
                      className="mini d"
                      type="button"
                      onClick={() =>
                        set((x) => ({
                          ...x,
                          invoices: x.invoices.filter((y) => y.id !== iv.id),
                        }))
                      }
                    >
                      Excluir
                    </button>
                  </>
                ) : null}
              </span>
            </header>
            <div className="form">
              <div>
                <label htmlFor={`iv-sup-${iv.id}`}>Fornecedor</label>
                <select
                  id={`iv-sup-${iv.id}`}
                  value={iv.supId ?? ""}
                  disabled={ro}
                  onChange={(e) =>
                    inv(iv.id, { supId: e.target.value || undefined })
                  }
                >
                  <option value="">Outro (digite ao lado)</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              {!iv.supId ? (
                <div>
                  <label htmlFor={`iv-emit-${iv.id}`}>Emitente</label>
                  <input
                    id={`iv-emit-${iv.id}`}
                    value={iv.emitName ?? ""}
                    disabled={ro}
                    onChange={(e) => inv(iv.id, { emitName: e.target.value })}
                  />
                </div>
              ) : null}
              <div>
                <label htmlFor={`iv-kind-${iv.id}`}>Documento</label>
                <select
                  id={`iv-kind-${iv.id}`}
                  value={iv.kind}
                  disabled={ro}
                  onChange={(e) => inv(iv.id, { kind: e.target.value })}
                >
                  {INVOICE_KINDS.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`iv-date-${iv.id}`}>Data</label>
                <input
                  id={`iv-date-${iv.id}`}
                  type="date"
                  value={iv.date ?? ""}
                  disabled={ro}
                  onChange={(e) => inv(iv.id, { date: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor={`iv-total-${iv.id}`}>Valor total (R$)</label>
                <MoneyInput
                  id={`iv-total-${iv.id}`}
                  value={Number(iv.total) || 0}
                  disabled={ro}
                  onChange={(v) => inv(iv.id, { total: v ?? 0 })}
                />
              </div>
            </div>

            <h3 style={{ fontSize: 13, margin: "18px 0 6px" }}>
              Rateio nos itens do orçamento
            </h3>
            <div className="scroll">
              <table>
                <tbody>
                  {(iv.alloc ?? []).map((a, i) => (
                    <tr key={i}>
                      <td className="w">
                        <select
                          aria-label="Item do orçamento"
                          value={a.itemId}
                          disabled={ro}
                          onChange={(e) =>
                            inv(iv.id, {
                              alloc: (iv.alloc ?? []).map((y, j) =>
                                j === i ? { ...y, itemId: e.target.value } : y,
                              ),
                            })
                          }
                        >
                          {items.map((it) => (
                            <option key={it.id} value={it.id}>
                              {it.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="num">
                        <MoneyInput
                          ariaLabel="Valor rateado"
                          className="num"
                          value={Number(a.v) || 0}
                          disabled={ro}
                          onChange={(v) =>
                            inv(iv.id, {
                              alloc: (iv.alloc ?? []).map((y, j) =>
                                j === i ? { ...y, v: v ?? 0 } : y,
                              ),
                            })
                          }
                        />
                      </td>
                      <td>
                        {!ro ? (
                          <button
                            className="mini"
                            type="button"
                            onClick={() =>
                              inv(iv.id, {
                                alloc: (iv.alloc ?? []).filter(
                                  (_, j) => j !== i,
                                ),
                              })
                            }
                          >
                            Remover
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!ro && items.length ? (
              <button
                className="mini"
                type="button"
                onClick={() =>
                  inv(iv.id, {
                    alloc: [
                      ...(iv.alloc ?? []),
                      {
                        itemId: items[0].id,
                        v: Math.max(0, (Number(iv.total) || 0) - allocSum),
                      },
                    ],
                  })
                }
              >
                + Ratear em um item
              </button>
            ) : null}
            {Math.abs(allocSum - (Number(iv.total) || 0)) > 0.5 ? (
              <p className="fine">
                Rateado {brl(allocSum)} de {brl(Number(iv.total) || 0)}.
              </p>
            ) : null}

            <h3 style={{ fontSize: 13, margin: "18px 0 6px" }}>Parcelas</h3>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Vencimento</th>
                    <th className="num">Valor</th>
                    <th>Forma</th>
                    <th>Paga</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {(iv.inst ?? []).map((i) => (
                    <tr key={i.id}>
                      <td>
                        <input
                          type="date"
                          aria-label="Vencimento"
                          value={i.due ?? ""}
                          disabled={ro}
                          onChange={(e) =>
                            inst(iv, i.id, { due: e.target.value })
                          }
                        />
                      </td>
                      <td className="num">
                        <MoneyInput
                          ariaLabel="Valor da parcela"
                          className="num"
                          value={Number(i.v) || 0}
                          disabled={ro}
                          onChange={(v) => inst(iv, i.id, { v: v ?? 0 })}
                        />
                      </td>
                      <td>
                        <select
                          aria-label="Forma de pagamento"
                          value={i.method ?? "Pix"}
                          disabled={ro}
                          onChange={(e) =>
                            inst(iv, i.id, { method: e.target.value })
                          }
                        >
                          {PAY_METHODS.map((m) => (
                            <option key={m}>{m}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <label
                          style={{
                            display: "inline-flex",
                            gap: 6,
                            alignItems: "center",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={!!i.paid}
                            disabled={ro}
                            onChange={(e) =>
                              inst(iv, i.id, {
                                paid: e.target.checked,
                                paidAt: e.target.checked ? todayLocal() : null,
                              })
                            }
                          />
                          {i.paid && i.paidAt ? fmtDate(i.paidAt) : ""}
                        </label>
                      </td>
                      <td>
                        {!ro ? (
                          <button
                            className="mini"
                            type="button"
                            onClick={() =>
                              inv(iv.id, {
                                inst: (iv.inst ?? []).filter(
                                  (y) => y.id !== i.id,
                                ),
                              })
                            }
                          >
                            Remover
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!ro ? (
              <button
                className="mini"
                type="button"
                onClick={() =>
                  inv(iv.id, {
                    inst: [
                      ...(iv.inst ?? []),
                      {
                        id: newId(),
                        due: todayLocal(),
                        v: Math.max(0, (Number(iv.total) || 0) - instSum),
                        paid: false,
                        method: "Pix",
                      },
                    ],
                  })
                }
              >
                + Parcela
              </button>
            ) : null}
            {Math.abs(instSum - (Number(iv.total) || 0)) > 0.5 ? (
              <p className="fine">
                Parcelas somam {brl(instSum)} de {brl(Number(iv.total) || 0)}.
              </p>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
