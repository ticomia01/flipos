"use client";
import { useState } from "react";
import { CATS, QCODES } from "@/engine/catalog";
import { brl, num } from "@/engine/format";
import { allCatalog } from "@/engine/params";
import type { Item } from "@/engine/types";
import { MoneyInput } from "@/components/ui/MoneyInput";
import { newId, patchById, type TabProps } from "./shared";

/**
 * Orçamento por cômodo com as 4 colunas do v9: orçado, comprometido (notas lançadas),
 * pago (parcelas pagas) e previsto a concluir. Quantidade automática vem da geometria do cômodo.
 */
export function BudgetTab({ o, set, ro, ctx, pc }: TabProps) {
  const [addKey, setAddKey] = useState<Record<string, string>>({});
  const catalog = allCatalog(ctx);
  const item = (id: string, patch: Partial<Item>) =>
    set((x) => ({ ...x, items: patchById(x.items, id, patch) }));
  const remove = (id: string) =>
    set((x) => ({
      ...x,
      items: x.items.filter((i) => i.id !== id),
      invoices: x.invoices.map((iv) => ({
        ...iv,
        alloc: (iv.alloc ?? []).filter((a) => a.itemId !== id),
      })),
    }));
  const add = (roomId: string | null) => {
    const key = addKey[roomId ?? "geral"];
    const ci = key ? catalog.find((c) => c.key === key) : null;
    const it: Item = ci
      ? {
          id: newId(),
          roomId,
          key: ci.key,
          cat: ci.cat,
          desc: ci.desc,
          uom: ci.unit,
          mode: "composicao",
          qtyCode: null,
          qty: 1,
        }
      : {
          id: newId(),
          roomId,
          cat: "01",
          desc: "Novo item",
          uom: "un",
          mode: "composicao",
          qtyCode: null,
          qty: 1,
          mat: 0,
          mo: 0,
        };
    set((x) => ({ ...x, items: [...x.items, it] }));
  };

  const groups = pc.byRoom.filter(
    (g) => g.n_items || g.id === null || o.rooms.some((r) => r.id === g.id),
  );

  return (
    <div>
      {pc.missingQ.length ? (
        <p className="alert">
          {pc.missingQ.length} item(ns) da curva A sem as cotações mínimas antes
          de contratar:{" "}
          {pc.missingQ
            .slice(0, 4)
            .map((x) => x.it.desc)
            .join(", ")}
          {pc.missingQ.length > 4 ? "…" : ""}
        </p>
      ) : null}
      {groups.map((g) => {
        const rows = pc.items.filter((x) => (x.it.roomId || null) === g.id);
        const gk = g.id ?? "geral";
        return (
          <section className="sec" key={gk} style={{ marginBottom: 32 }}>
            <header>
              <h2>{g.n}</h2>
              <span>
                orçado {brl(g.orc)} · previsto {brl(g.prev)} · pago{" "}
                {brl(g.paid)}
              </span>
            </header>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Item</th>
                    <th className="num">Qtd.</th>
                    <th>Un.</th>
                    <th className="num">Material/un</th>
                    <th className="num">Mão de obra/un</th>
                    <th className="num">Orçado</th>
                    <th className="num">Comprometido</th>
                    <th className="num">Pago</th>
                    <th className="num">Previsto</th>
                    <th>Curva</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ it, c, abc }) => (
                    <tr
                      key={it.id}
                      style={c.off ? { opacity: 0.5 } : undefined}
                    >
                      <td className="w" style={{ minWidth: 220 }}>
                        <input
                          aria-label="Descrição do item"
                          value={it.desc ?? ""}
                          disabled={ro}
                          onChange={(e) =>
                            item(it.id, { desc: e.target.value })
                          }
                        />
                        <span className="fine">
                          {CATS.find(([k]) => k === it.cat)?.[1]}
                          {it.qtyCode
                            ? ` · auto: ${QCODES[it.qtyCode.replace(/[*\d.]+$/, "")] ?? it.qtyCode}`
                            : ""}
                        </span>
                      </td>
                      <td className="num" style={{ minWidth: 110 }}>
                        {it.qtyCode ? (
                          <>
                            {num(c.qty, 2)}{" "}
                            {!ro ? (
                              <button
                                className="mini"
                                type="button"
                                title="Passar para quantidade manual"
                                onClick={() =>
                                  item(it.id, { qtyCode: null, qty: c.qty })
                                }
                              >
                                editar
                              </button>
                            ) : null}
                          </>
                        ) : (
                          <>
                            <MoneyInput
                              ariaLabel="Quantidade"
                              className="num"
                              value={Number(it.qty) || 0}
                              disabled={ro}
                              onChange={(v) => item(it.id, { qty: v ?? 0 })}
                            />
                            {it.autoCode && !ro ? (
                              <button
                                className="mini"
                                type="button"
                                title="Voltar à quantidade automática"
                                onClick={() =>
                                  item(it.id, { qtyCode: it.autoCode })
                                }
                              >
                                auto
                              </button>
                            ) : null}
                          </>
                        )}
                      </td>
                      <td>{it.uom}</td>
                      <td className="num">
                        <MoneyInput
                          ariaLabel="Material por unidade"
                          className="num"
                          value={
                            it.mat == null || it.mat === ""
                              ? null
                              : Number(it.mat)
                          }
                          placeholder={num(c.baseMat, 2)}
                          disabled={ro}
                          onChange={(v) => item(it.id, { mat: v })}
                        />
                      </td>
                      <td className="num">
                        <MoneyInput
                          ariaLabel="Mão de obra por unidade"
                          className="num"
                          value={
                            it.mo == null || it.mo === "" ? null : Number(it.mo)
                          }
                          placeholder={num(c.baseMo, 2)}
                          disabled={ro}
                          onChange={(v) => item(it.id, { mo: v })}
                        />
                      </td>
                      <td className="cellnum">{brl(c.orc)}</td>
                      <td className="cellnum">{brl(c.com)}</td>
                      <td className="cellnum">{brl(c.paid)}</td>
                      <td className={`cellnum ${c.dev > 0.5 ? "lo" : ""}`}>
                        {brl(c.prev)}
                      </td>
                      <td>{abc}</td>
                      <td>
                        {!ro ? (
                          <button
                            className="mini"
                            type="button"
                            onClick={() => remove(it.id)}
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
              <div
                className="acts"
                style={{ gap: 8, marginTop: 8, flexWrap: "wrap" }}
              >
                <select
                  aria-label={`Item do catálogo para ${g.n}`}
                  value={addKey[gk] ?? ""}
                  onChange={(e) =>
                    setAddKey((x) => ({ ...x, [gk]: e.target.value }))
                  }
                  style={{ maxWidth: 320 }}
                >
                  <option value="">Item livre</option>
                  {CATS.map(([k, n]) => (
                    <optgroup key={k} label={n}>
                      {catalog
                        .filter((c) => c.cat === k)
                        .map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.desc} ({c.unit})
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
                <button
                  className="mini"
                  type="button"
                  onClick={() => add(g.id)}
                >
                  + Adicionar item
                </button>
              </div>
            ) : null}
          </section>
        );
      })}
      <p className="fine">
        Material e mão de obra vazios usam o catálogo (mostrado em cinza) ×
        multiplicador do acabamento; perdas de{" "}
        {num(Number(ctx.orgParams.perda ?? 8), 0)}% entram só no material de
        pisos, revestimentos, gesso e impermeabilização. Previsto = o maior
        entre orçado, comprometido e pago.
      </p>
    </div>
  );
}
