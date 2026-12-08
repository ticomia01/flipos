import Link from "next/link";
import {
  KINDS,
  MODALITIES,
  OBJECTIVES,
  type Property,
} from "@/lib/backend/types";
import { PhaseSelect } from "../PhaseSelect";
import { FichaTabs } from "./FichaTabs";

/** Cabeçalho comum das abas da ficha: nome, tipo, objetivo, fase e abas. */
export function FichaHeader({ p }: { p: Property }) {
  return (
    <>
      <div className="head">
        <div>
          <p className="eyebrow">
            <Link href="/imoveis">IMÓVEIS</Link> · FICHA
          </p>
          <h1>
            {p.name}
            <b>{[KINDS[p.kind], p.city].filter(Boolean).join(" · ")}</b>
          </h1>
          <p className="sub">
            {OBJECTIVES[p.objective]} · {MODALITIES[p.modality]}
          </p>
        </div>
        <div className="acts" style={{ minWidth: 220 }}>
          <PhaseSelect id={p.id} phase={p.phase} name={p.name} />
        </div>
      </div>
      <FichaTabs id={p.id} />
    </>
  );
}
