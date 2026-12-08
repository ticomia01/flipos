"use client";
import { MODS, isLeil } from "@/engine/catalog";
import { brl, num } from "@/engine/format";
import {
  QUICK_OBJ,
  QUICK_UF,
  quickDefaults,
  type QuickInput,
} from "@/engine/quick";
import { ChkF, NumF, Seg, SelF, TxtF, type Bind } from "./inputs";

const PFPJ = [
  ["PF", "Pessoa física"],
  ["PJ", "Pessoa jurídica"],
] as const;

/** Todos os campos da calculadora, na ordem do v9. Controlado: quem usa guarda o estado. */
export function QuickForm({
  value,
  onChange,
  readOnly,
  idp = "cq",
}: {
  value: QuickInput;
  onChange: (v: QuickInput) => void;
  readOnly?: boolean;
  idp?: string;
}) {
  const c = value;
  const b: Bind = {
    v: c,
    set: (p) => onChange({ ...c, ...p }),
    readOnly,
    idp,
  };
  const d = quickDefaults(c);
  const flip = c.obj === "flip";
  const buy = c.obj !== "reformar_morar";
  const leil = isLeil(c.mod);
  const area = Number(c.area) || 1;
  return (
    <div style={{ display: "grid", gap: 34 }}>
      <Seg
        label="Objetivo"
        value={c.obj}
        disabled={readOnly}
        opts={Object.entries(QUICK_OBJ) as [QuickInput["obj"], string][]}
        onPick={(obj) => b.set({ obj })}
      />
      {buy ? (
        <section className="sec">
          <h2>Compra</h2>
          <div className="form" style={{ marginTop: 14 }}>
            <SelF
              b={b}
              k="mod"
              label="Modalidade"
              full
              opts={Object.entries(MODS)}
              onPick={() => ({ leil: null, adv: null, cart: null })}
            />
            <SelF b={b} k="vend" label="Vendedor" opts={PFPJ} />
            <SelF b={b} k="comp" label="Comprador" opts={PFPJ} />
            <SelF
              b={b}
              k="uf"
              label="Local"
              opts={Object.entries(QUICK_UF).map(([k, v]) => [k, v.n] as const)}
              onPick={() => ({ itbi: null, cub: null })}
            />
            <SelF
              b={b}
              k="tipo"
              label="Tipo"
              opts={[
                ["apartamento", "Apartamento"],
                ["casa", "Casa"],
              ]}
            />
            <ChkF
              b={b}
              k="novo"
              label="Imóvel novo (1ª transmissão)"
              onPick={() => ({ itbi: null })}
            />
            <ChkF b={b} k="ocup" label="Imóvel ocupado" />
          </div>
        </section>
      ) : null}

      <section className="sec">
        <h2>Imóvel e valores</h2>
        <div className="form" style={{ marginTop: 14 }}>
          <TxtF
            b={b}
            k="nome"
            label="Nome ou endereço"
            full
            ph="Ex.: SQN 710, bloco A"
          />
          <NumF b={b} k="area" label="Área (m²)" />
          {buy ? (
            <NumF
              b={b}
              k="preco"
              label={leil ? "Lance (R$)" : "Preço de compra (R$)"}
            />
          ) : (
            <NumF b={b} k="vAtual" label="Valor atual do imóvel (R$)" />
          )}
          {buy && c.uf === "SP" ? (
            <NumF b={b} k="valRef" label="Valor venal de referência (R$)" />
          ) : null}
          <NumF
            b={b}
            k="venda"
            label={
              flip
                ? "Preço de venda (R$)"
                : "Valor de mercado após a reforma (R$)"
            }
          />
          {flip ? (
            <>
              <NumF
                b={b}
                k="vMenor"
                label="Valor comercial menor (R$)"
                ph="opcional"
              />
              <NumF
                b={b}
                k="vMaior"
                label="Valor comercial maior (R$)"
                ph="opcional"
              />
            </>
          ) : null}
        </div>
        <p className="fine">
          R$/m²: {buy ? `compra ${brl((Number(c.preco) || 0) / area)} · ` : ""}
          {flip ? "venda" : "mercado"} {brl((Number(c.venda) || 0) / area)}
        </p>
      </section>

      <section className="sec">
        <h2>Reforma</h2>
        <div style={{ marginTop: 12 }}>
          <Seg
            label="Como estimar a reforma"
            value={c.refMet === "projeto" ? "manual" : c.refMet}
            disabled={readOnly}
            opts={[
              ["cub", "Por m² (CUB)"],
              ["manual", "Valor fechado"],
            ]}
            onPick={(refMet) => b.set({ refMet })}
          />
        </div>
        <div className="form" style={{ marginTop: 14 }}>
          {c.refMet === "cub" ? (
            <>
              <NumF b={b} k="seca" label="Área seca a reformar (m²)" />
              <NumF b={b} k="molhada" label="Área molhada a reformar (m²)" />
              <SelF
                b={b}
                k="padrao"
                label="Padrão"
                opts={[
                  ["baixo", "Baixo (0,8)"],
                  ["medio", "Médio (1,0)"],
                  ["alto", "Alto (1,2)"],
                ]}
              />
              <SelF
                b={b}
                k="tipol"
                label="Tipologia"
                opts={[
                  ["residencial", "Residencial (1,0)"],
                  ["comercial", "Comercial (1,25)"],
                ]}
              />
              <SelF
                b={b}
                k="turno"
                label="Turno"
                opts={[
                  ["diurno", "Diurno (1,0)"],
                  ["noturno", "Noturno (1,2)"],
                ]}
              />
              <NumF b={b} k="cub" label="CUB R$/m²" ph={num(d.cub, 2)} />
              <NumF b={b} k="rel" label="Relação custo/CUB" />
            </>
          ) : (
            <NumF b={b} k="refManual" label="Valor total da reforma (R$)" />
          )}
          <NumF b={b} k="obraM" label="Tempo de obra (meses)" />
          <NumF b={b} k="serv" label="Projetos, ART e serviços (R$)" />
        </div>
      </section>

      {buy ? (
        <section className="sec">
          <h2>Custos da compra</h2>
          <p className="fine" style={{ marginTop: 4 }}>
            Campos vazios usam o valor automático da modalidade e do local,
            mostrado em cinza.
          </p>
          <div className="form" style={{ marginTop: 10 }}>
            {leil ? (
              <NumF
                b={b}
                k="leil"
                label="Comissão do leiloeiro (%)"
                ph={num(d.leil, 2)}
              />
            ) : null}
            <NumF b={b} k="itbi" label="ITBI (%)" ph={num(d.itbi, 2)} />
            <NumF
              b={b}
              k="cart"
              label={
                c.mod === "leilao_judicial"
                  ? "Carta de arrematação e registro (R$)"
                  : "Escritura e registro (R$)"
              }
              ph={num(d.cart, 0)}
            />
            <NumF
              b={b}
              k="adv"
              label={
                leil
                  ? "Advogado e assessoria (R$)"
                  : "Certidões e assessoria (R$)"
              }
              ph={num(d.adv, 0)}
            />
            <NumF
              b={b}
              k="deb"
              label="Débitos assumidos: condomínio, IPTU (R$)"
            />
            {c.mod === "mercado" ? (
              <NumF b={b} k="corrC" label="Corretagem na compra (%)" />
            ) : null}
            {c.ocup ? (
              <>
                <NumF b={b} k="desocC" label="Custo de desocupação (R$)" />
                <NumF b={b} k="desocM" label="Prazo de desocupação (meses)" />
              </>
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="sec">
        <h2>
          {c.obj === "reformar_morar" ? "Durante a obra" : "Carregamento"}
        </h2>
        <div className="form" style={{ marginTop: 14 }}>
          {flip ? (
            <NumF
              b={b}
              k="vendaM"
              label="Tempo até vender após a obra (meses)"
            />
          ) : null}
          {c.obj !== "reformar_morar" ? (
            <>
              <NumF b={b} k="condo" label="Condomínio/mês (R$)" />
              <NumF b={b} k="extra" label="Taxa extra/mês (R$)" />
              <NumF b={b} k="iptuA" label="IPTU anual (R$)" />
              <NumF b={b} k="util" label="Água, luz e gás/mês (R$)" />
            </>
          ) : null}
          {!flip ? (
            <NumF
              b={b}
              k="aluguel"
              label="Aluguel pago enquanto não mora (R$/mês)"
            />
          ) : null}
          <NumF b={b} k="outras" label="Outras despesas (R$)" />
          {flip ? <NumF b={b} k="contab" label="Contador e IR (R$)" /> : null}
        </div>
      </section>

      {buy ? (
        <section className="sec">
          <h2>Financiamento</h2>
          <div className="form" style={{ marginTop: 14 }}>
            <NumF b={b} k="finPct" label="Financiado (% do preço)" />
            <NumF b={b} k="jurosA" label="Juros (% a.a.)" />
            {!flip ? <NumF b={b} k="finPrazo" label="Prazo (meses)" /> : null}
          </div>
        </section>
      ) : null}

      {flip ? (
        <section className="sec">
          <h2>Venda e impostos</h2>
          <div className="form" style={{ marginTop: 14 }}>
            <NumF b={b} k="corrV" label="Corretagem na venda (%)" />
            {c.comp === "PF" ? (
              <>
                <NumF
                  b={b}
                  k="comprov"
                  label="Reforma comprovada com nota (%)"
                />
                <ChkF
                  b={b}
                  k="isUnico"
                  label="Único imóvel, venda até R$ 440 mil"
                />
                <ChkF
                  b={b}
                  k="is180"
                  label="Vai reinvestir em residência em 180 dias"
                />
              </>
            ) : null}
            <NumF b={b} k="oppM" label="Custo de oportunidade (% a.m.)" />
          </div>
        </section>
      ) : null}
    </div>
  );
}
