import { expect, test } from "@playwright/test";

const email = (info: { project: { name: string } }, tag: string) =>
  `${tag}-${info.project.name}-${Date.now()}@teste.com`;

test("sem login vai para /entrar", async ({ page }) => {
  await page.goto("/painel");
  await expect(page).toHaveURL(/\/entrar\?next=%2Fpainel/);
  await expect(page.getByRole("heading", { name: /Flip\s?OS/ })).toBeVisible();
});

test("primeiro acesso: conta, imóvel e limite do grátis", async ({
  page,
}, info) => {
  await page.goto("/entrar");
  await page.getByLabel(/e-mail/i).fill(email(info, "turchi"));
  await page.getByRole("button", { name: "Entrar" }).click();

  await expect(page).toHaveURL(/\/onboarding/);
  await page.getByLabel(/Nome da conta/).fill("Turchi Invest");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page).toHaveURL(/\/painel/);
  await expect(
    page.getByRole("heading", { name: /Turchi Invest/ }),
  ).toBeVisible();

  await page.goto("/imoveis");
  await page.getByLabel("Nome ou endereço").fill("Apto 402");
  await page.getByLabel("Modalidade de compra").selectOption("leilao_judicial");
  await page.getByRole("button", { name: "Cadastrar imóvel" }).click();
  await expect(page.getByRole("cell", { name: /Apto 402/ })).toBeVisible();
  await expect(page.getByLabel("Fase de Apto 402")).toHaveValue("oportunidade");
  await expect(
    page.getByRole("cell", { name: "Leilão judicial" }),
  ).toBeVisible();

  await page.getByLabel("Nome ou endereço").fill("Casa Lago");
  await page.getByRole("button", { name: "Cadastrar imóvel" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("1 imóvel ativo");

  // arquivar libera a vaga
  await page.getByLabel("Fase de Apto 402").selectOption("vendido");
  await expect(page.getByLabel("Fase de Apto 402")).toHaveValue("vendido");
  await page.getByLabel("Nome ou endereço").fill("Casa Lago");
  await page.getByRole("button", { name: "Cadastrar imóvel" }).click();
  await expect(page.getByRole("cell", { name: /Casa Lago/ })).toBeVisible();

  // reativar o vendido é barrado e o seletor volta
  await page.getByLabel("Fase de Apto 402").selectOption("obra");
  await expect(page.locator("p[role=alert]").first()).toContainText(
    "1 imóvel ativo",
  );
  await expect(page.getByLabel("Fase de Apto 402")).toHaveValue("vendido");
});

test("navegação certa para o tamanho da tela", async ({ page }, info) => {
  await page.goto("/entrar");
  await page.getByLabel(/e-mail/i).fill(email(info, "nav"));
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByLabel(/Nome da conta/).fill("Conta Nav");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page).toHaveURL(/\/painel/);
  const mobile = info.project.name === "mobile";
  await expect(page.getByRole("navigation", { name: "Seções" })).toBeVisible({
    visible: mobile,
  });
  await expect(page.getByRole("navigation", { name: "Principal" })).toBeVisible(
    { visible: !mobile },
  );
});
