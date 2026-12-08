import { expect, test, type Page } from "@playwright/test";

const email = (info: { project: { name: string } }, tag: string) =>
  `${tag}-${info.project.name}-${Date.now()}@teste.com`;

async function signup(page: Page, mail: string, conta: string) {
  await page.goto("/entrar");
  await page
    .getByLabel(/e-mail/i)
    .filter({ visible: true })
    .fill(mail);
  await page
    .getByRole("button", { name: "Entrar" })
    .filter({ visible: true })
    .click();
  await page
    .getByLabel(/Nome da conta/)
    .filter({ visible: true })
    .fill(conta);
  await page
    .getByRole("button", { name: "Criar conta" })
    .filter({ visible: true })
    .click();
  await expect(page).toHaveURL(/\/painel/);
}

const results = (page: Page) =>
  page.getByTestId("calc-results").filter({ visible: true });

test("calculadora avulsa: recalcula, sem NaN, vira imóvel, limite do grátis guarda rascunho", async ({
  page,
}, info) => {
  await signup(page, email(info, "calc"), "Conta Calc");
  await page.goto("/calculadora");
  const preco = page
    .getByLabel("Preço de compra (R$)")
    .filter({ visible: true });
  await preco.fill("400.000");
  await expect(results(page)).toContainText("Lucro líquido");
  await expect(
    page.getByTestId("verdict").filter({ visible: true }),
  ).toBeVisible();
  const before = await results(page).innerText();
  await preco.fill("");
  await expect(results(page)).not.toContainText("NaN");
  await preco.fill("450000");
  await expect.poll(async () => results(page).innerText()).not.toBe(before);
  await page
    .getByLabel("Nome ou endereço")
    .filter({ visible: true })
    .fill("SQN 710 bloco A");

  // modo morar troca os campos
  await page
    .getByRole("button", { name: "Comprar e reformar para morar" })
    .filter({ visible: true })
    .click();
  await expect(results(page)).toContainText("Custo total para morar");
  await page
    .getByRole("button", { name: "Comprar, reformar e vender" })
    .filter({ visible: true })
    .click();

  await page
    .getByRole("button", { name: "Criar imóvel com este cenário" })
    .filter({ visible: true })
    .click();
  await expect(page).toHaveURL(/\/imoveis\/[\w-]+$/);
  await expect(
    page
      .getByRole("heading", { name: /SQN 710 bloco A/ })
      .filter({ visible: true }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Preço de compra (R$)").filter({ visible: true }),
  ).toHaveValue("450.000");
  await expect(
    page.getByLabel("Fase de SQN 710 bloco A").filter({ visible: true }),
  ).toHaveValue("analise");

  // segundo imóvel no grátis: mensagem e rascunho preservado
  await page.goto("/calculadora");
  await page
    .getByLabel("Nome ou endereço")
    .filter({ visible: true })
    .fill("Casa do Lago");
  await page
    .getByRole("button", { name: "Criar imóvel com este cenário" })
    .filter({ visible: true })
    .click();
  await expect(page.locator("p[role=alert]")).toContainText("1 imóvel ativo");
  await page.reload();
  await expect(
    page.getByLabel("Nome ou endereço").filter({ visible: true }),
  ).toHaveValue("Casa do Lago");
});

test("ficha do imóvel: dados, cenários, comparador e isolamento", async ({
  page,
  browser,
}, info) => {
  await signup(page, email(info, "ficha"), "Conta Ficha");
  await page.goto("/imoveis");
  await page
    .getByLabel("Nome ou endereço")
    .filter({ visible: true })
    .fill("Apto 402");
  await page
    .getByRole("button", { name: "Cadastrar imóvel" })
    .filter({ visible: true })
    .click();
  await page
    .getByRole("link", { name: "Apto 402" })
    .filter({ visible: true })
    .click();
  await expect(page).toHaveURL(/\/imoveis\/[\w-]+$/);
  const url = page.url();

  await page
    .getByLabel("Área (m²)")
    .filter({ visible: true })
    .first()
    .fill("82,5");
  await page.getByLabel("Cidade").filter({ visible: true }).fill("Brasília");
  await page
    .getByRole("button", { name: "Salvar dados" })
    .filter({ visible: true })
    .click();
  await expect(
    page.getByRole("status").filter({ visible: true }),
  ).toContainText("Dados salvos");
  await page.reload();
  await expect(page.locator("#pf-area")).toHaveValue("82,5");
  await expect(page.locator("#pf-city")).toHaveValue("Brasília");

  // cenário Base
  await expect(
    page.getByRole("tab", { name: /Base/ }).filter({ visible: true }),
  ).toBeVisible();
  await page
    .getByLabel("Preço de compra (R$)")
    .filter({ visible: true })
    .fill("420.000");
  await page
    .getByRole("button", { name: "Salvar cenário" })
    .filter({ visible: true })
    .click();
  await expect(
    page.getByRole("status").filter({ visible: true }),
  ).toContainText('Cenário "Base" salvo');

  await page
    .getByRole("button", { name: "Duplicar" })
    .filter({ visible: true })
    .click();
  await expect(
    page.getByRole("tab", { name: /Base \(cópia\)/ }).filter({ visible: true }),
  ).toHaveAttribute("aria-selected", "true");
  await page
    .getByLabel("Nome do cenário")
    .filter({ visible: true })
    .fill("Lance agressivo");
  await page
    .getByLabel("Preço de compra (R$)")
    .filter({ visible: true })
    .fill("380.000");
  await page
    .getByRole("button", { name: "Salvar cenário" })
    .filter({ visible: true })
    .click();
  await expect(
    page
      .getByRole("tab", { name: "Lance agressivo" })
      .filter({ visible: true }),
  ).toBeVisible();

  await page.getByLabel("Comparar Base").filter({ visible: true }).check();
  await page
    .getByLabel("Comparar Lance agressivo")
    .filter({ visible: true })
    .check();
  const cmp = page.getByTestId("compare").filter({ visible: true });
  await expect(cmp).toContainText("R$ 420.000");
  await expect(cmp).toContainText("R$ 380.000");
  await expect(cmp.locator("td.hi").first()).toBeVisible();

  await page.reload();
  await expect(
    page
      .getByRole("tab", { name: "Lance agressivo" })
      .filter({ visible: true }),
  ).toBeVisible();
  await page
    .getByRole("tab", { name: "Lance agressivo" })
    .filter({ visible: true })
    .click();
  await page
    .getByRole("button", { name: "Excluir cenário" })
    .filter({ visible: true })
    .click();
  await expect(
    page
      .getByRole("tab", { name: "Lance agressivo" })
      .filter({ visible: true }),
  ).toHaveCount(0);
  await expect(
    page
      .getByRole("button", { name: "Excluir cenário" })
      .filter({ visible: true }),
  ).toBeDisabled();

  // outra pessoa não vê
  const other = await browser.newContext();
  const p2 = await other.newPage();
  await signup(p2, email(info, "intruso"), "Outra Conta");
  await p2.goto(url);
  await expect(
    p2.getByRole("heading", { name: /não encontrado/ }),
  ).toBeVisible();
  await expect(p2.getByText("Apto 402")).toHaveCount(0);
  await other.close();
});

test("configurações: meta de margem muda o lance máximo", async ({
  page,
}, info) => {
  await signup(page, email(info, "cfg"), "Conta Cfg");
  await page.goto("/calculadora");
  await page
    .getByLabel("Preço de compra (R$)")
    .filter({ visible: true })
    .fill("400000");
  const maxKpi = results(page)
    .locator(".kpi", { hasText: "Oferta máxima" })
    .locator(".v");
  const before = await maxKpi.innerText();
  await page.goto("/configuracoes");
  await page
    .getByLabel("Meta de margem líquida (%)")
    .filter({ visible: true })
    .fill("30");
  await page
    .getByLabel("Prazo máximo (meses)")
    .filter({ visible: true })
    .fill("5");
  await page
    .getByRole("button", { name: "Salvar configurações" })
    .filter({ visible: true })
    .click();
  await expect(
    page.getByRole("status").filter({ visible: true }),
  ).toContainText("salvas");
  await page.reload();
  await expect(
    page.getByLabel("Meta de margem líquida (%)").filter({ visible: true }),
  ).toHaveValue("30");
  await page.goto("/calculadora");
  await expect(maxKpi).not.toHaveText(before);
  await expect(
    page.getByTestId("verdict").filter({ visible: true }),
  ).toContainText(/prazo passa de 5 meses|Perde do banco/);
});
