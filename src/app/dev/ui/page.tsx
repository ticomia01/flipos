import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export default function UiShowcase() {
  return (
    <main className="view" style={{ padding: "36px 24px", margin: "0 auto" }}>
      <div className="head">
        <div>
          <p className="eyebrow">DESIGN SYSTEM</p>
          <h1>
            Flip<b>OS</b>
          </h1>
          <p className="sub">
            Vitrine dos componentes com os tokens do FlipOS Minimal.
          </p>
        </div>
        <ThemeToggle />
      </div>
      <div className="kpis">
        <div className="kpi">
          <p className="eyebrow">LUCRO LÍQUIDO</p>
          <p className="v">R$ 182 mil</p>
        </div>
        <div className="kpi">
          <p className="eyebrow">ROI</p>
          <p className="v hi">24,6%</p>
        </div>
        <div className="kpi">
          <p className="eyebrow">ESTOURO</p>
          <p className="v lo">R$ 8 mil</p>
        </div>
      </div>
      <div className="acts" style={{ marginTop: 32 }}>
        <Button>Salvar</Button>
        <Button variant="ghost">Cancelar</Button>
        <Button variant="mini">Detalhes</Button>
        <span className="pill t">Em obra</span>
        <span className="pill c">Atenção</span>
      </div>
      <div className="form" style={{ marginTop: 32 }}>
        <Field id="f1" label="Preço de compra">
          <input id="f1" defaultValue="R$ 520.000" />
        </Field>
        <Field id="f2" label="Cidade" hint="Usada para ITBI e cartório.">
          <select id="f2" defaultValue="DF">
            <option value="DF">Brasília/DF</option>
            <option value="SP">São Paulo/SP</option>
          </select>
        </Field>
      </div>
    </main>
  );
}
