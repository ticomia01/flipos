import type { Room } from "@/engine/types";

export const banheiro = (): Room => ({
  id: "b1",
  type: "banheiro",
  name: "Banheiro",
  w: 1.8,
  l: 2.4,
  h: 2.6,
  wet: true,
  revH: 2.6,
  openings: [
    { id: "o1", kind: "porta", w: 0.7, h: 2.1, qty: 1 },
    { id: "o2", kind: "janela", w: 0.6, h: 0.6, qty: 1 },
  ],
  c: { t: 3, i: 1, lz: 2, ag: 3, es: 3 },
});

export const quarto = (w = 3, l = 4): Room => ({
  id: "q1",
  type: "quarto",
  name: "Quarto",
  w,
  l,
  h: 2.6,
  openings: [],
  c: {},
});
