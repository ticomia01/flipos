"use client";
import { useState } from "react";
import { FINISH, ROOM_TYPES, type RoomType } from "@/engine/catalog";
import { genItems, newRoom, tplItems } from "@/engine/budget";
import { num } from "@/engine/format";
import { geo } from "@/engine/geometry";
import type { Opening, Room } from "@/engine/types";
import { NumIn, newId, patchById, type TabProps } from "./shared";

const COUNTS: [keyof NonNullable<Room["c"]>, string][] = [
  ["t", "Tomadas"],
  ["i", "Interruptores"],
  ["lz", "Pontos de luz"],
  ["ag", "Pontos de água"],
  ["es", "Pontos de esgoto"],
  ["mc", "Marcenaria (m)"],
  ["bc", "Bancada (m)"],
];

/** Cômodos com medidas, vãos e pontos. Cada cômodo novo já traz os itens do modelo do tipo. */
export function RoomsTab({ o, set, ro, ctx }: TabProps) {
  const [type, setType] = useState<RoomType>("quarto");
  const hasGeneral = o.items.some((i) => !i.roomId);
  const room = (id: string, patch: Partial<Room>) =>
    set((x) => ({ ...x, rooms: patchById(x.rooms, id, patch) }));
  const addRoom = () =>
    set((x) => {
      const n = x.rooms.filter((r) => r.type === type).length;
      const r = newRoom(
        type,
        n ? `${ROOM_TYPES[type]} ${n + 1}` : undefined,
        newId,
      );
      return {
        ...x,
        rooms: [...x.rooms, r],
        items: [...x.items, ...tplItems(ctx, r, newId)],
      };
    });
  const removeRoom = (id: string) =>
    set((x) => ({
      ...x,
      rooms: x.rooms.filter((r) => r.id !== id),
      items: x.items.filter((i) => i.roomId !== id),
    }));
  const op = (r: Room, oid: string, patch: Partial<Opening>) =>
    room(r.id, { openings: patchById(r.openings ?? [], oid, patch) });

  return (
    <div>
      {!ro ? (
        <div className="form" style={{ alignItems: "end", marginBottom: 24 }}>
          <div>
            <label htmlFor="ob-rtype">Tipo de cômodo</label>
            <select
              id="ob-rtype"
              value={type}
              onChange={(e) => setType(e.target.value as RoomType)}
            >
              {Object.entries(ROOM_TYPES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div className="acts" style={{ gap: 10, flexWrap: "wrap" }}>
            <button className="btn" type="button" onClick={addRoom}>
              Adicionar cômodo
            </button>
            {!hasGeneral ? (
              <button
                className="ghost"
                type="button"
                onClick={() =>
                  set((x) => ({
                    ...x,
                    items: [...x.items, ...genItems(ctx, newId)],
                  }))
                }
              >
                Adicionar itens gerais (limpeza, projeto, caçamba)
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
      {!o.rooms.length ? (
        <p className="c">
          Nenhum cômodo ainda. Adicione os cômodos para gerar o orçamento com as
          quantidades certas.
        </p>
      ) : null}
      {o.rooms.map((r) => {
        const g = geo(r);
        return (
          <section className="sec" key={r.id} style={{ marginBottom: 28 }}>
            <header>
              <input
                aria-label="Nome do cômodo"
                value={r.name}
                disabled={ro}
                onChange={(e) => room(r.id, { name: e.target.value })}
                style={{ fontWeight: 700, fontSize: 17, maxWidth: 320 }}
              />
              <span>
                {ROOM_TYPES[r.type]} · piso {num(g.A, 2)} m² · parede{" "}
                {num(g.W, 1)} m²
                {r.wet ? ` · revestida ${num(g.WR, 1)} m²` : ""} · rodapé{" "}
                {num(g.RD, 1)} m ·{" "}
                {o.items.filter((i) => i.roomId === r.id).length} itens
                {!ro ? (
                  <>
                    {" · "}
                    <button
                      className="mini d"
                      type="button"
                      onClick={() => removeRoom(r.id)}
                    >
                      Excluir cômodo
                    </button>
                  </>
                ) : null}
              </span>
            </header>
            <div
              className="acts"
              style={{ flexWrap: "wrap", gap: 14, fontSize: 13 }}
            >
              <label>
                Largura (m){" "}
                <NumIn
                  v={r.w}
                  ro={ro}
                  label="Largura"
                  on={(w) => room(r.id, { w })}
                />
              </label>
              <label>
                Comprimento (m){" "}
                <NumIn
                  v={r.l}
                  ro={ro}
                  label="Comprimento"
                  on={(l) => room(r.id, { l })}
                />
              </label>
              <label>
                Pé-direito (m){" "}
                <NumIn
                  v={r.h}
                  ro={ro}
                  label="Pé-direito"
                  on={(h) => room(r.id, { h })}
                />
              </label>
              <label
                style={{ display: "inline-flex", gap: 6, alignItems: "center" }}
              >
                <input
                  type="checkbox"
                  checked={!!r.wet}
                  disabled={ro}
                  onChange={(e) => room(r.id, { wet: e.target.checked })}
                />
                Área molhada
              </label>
              {r.wet ? (
                <label>
                  Revestimento até (m){" "}
                  <NumIn
                    v={r.revH}
                    ro={ro}
                    label="Altura do revestimento"
                    on={(revH) => room(r.id, { revH })}
                  />
                </label>
              ) : null}
              <label>
                Acabamento{" "}
                <select
                  aria-label="Acabamento"
                  value={r.finish ?? "herdar"}
                  disabled={ro}
                  onChange={(e) =>
                    room(r.id, { finish: e.target.value as Room["finish"] })
                  }
                  style={{ width: "auto" }}
                >
                  <option value="herdar">Padrão da obra</option>
                  {Object.entries(FINISH).map(([k, [n]]) => (
                    <option key={k} value={k}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div
              className="acts"
              style={{ flexWrap: "wrap", gap: 14, fontSize: 13, marginTop: 10 }}
            >
              {COUNTS.map(([k, l]) => (
                <label key={k}>
                  {l}{" "}
                  <NumIn
                    v={r.c?.[k]}
                    w={56}
                    ro={ro}
                    step="1"
                    label={`${l} em ${r.name}`}
                    on={(n) => room(r.id, { c: { ...r.c, [k]: n } })}
                  />
                </label>
              ))}
            </div>
            <div className="scroll" style={{ marginTop: 12 }}>
              <table>
                <thead>
                  <tr>
                    <th>Vão</th>
                    <th className="num">Largura (m)</th>
                    <th className="num">Altura (m)</th>
                    <th className="num">Quantidade</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {(r.openings ?? []).map((x) => (
                    <tr key={x.id}>
                      <td>
                        <select
                          aria-label="Tipo de vão"
                          value={x.kind}
                          disabled={ro}
                          onChange={(e) =>
                            op(r, x.id, {
                              kind: e.target.value as Opening["kind"],
                            })
                          }
                        >
                          <option value="porta">Porta</option>
                          <option value="janela">Janela</option>
                          <option value="vao">Vão livre</option>
                        </select>
                      </td>
                      <td className="num">
                        <NumIn
                          v={x.w}
                          ro={ro}
                          label="Largura do vão"
                          on={(w) => op(r, x.id, { w })}
                        />
                      </td>
                      <td className="num">
                        <NumIn
                          v={x.h}
                          ro={ro}
                          label="Altura do vão"
                          on={(h) => op(r, x.id, { h })}
                        />
                      </td>
                      <td className="num">
                        <NumIn
                          v={x.qty}
                          ro={ro}
                          step="1"
                          label="Quantidade de vãos"
                          on={(qty) => op(r, x.id, { qty })}
                        />
                      </td>
                      <td>
                        {!ro ? (
                          <button
                            className="mini"
                            type="button"
                            onClick={() =>
                              room(r.id, {
                                openings: (r.openings ?? []).filter(
                                  (y) => y.id !== x.id,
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
                style={{ marginTop: 8 }}
                onClick={() =>
                  room(r.id, {
                    openings: [
                      ...(r.openings ?? []),
                      { id: newId(), kind: "porta", w: 0.8, h: 2.1, qty: 1 },
                    ],
                  })
                }
              >
                + Vão
              </button>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
