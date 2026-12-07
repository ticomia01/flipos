import { describe, expect, it } from "vitest";
import { friendlyDbError } from "@/lib/errors";
import { isPublicPath, safeNext } from "@/lib/routes";

describe("rotas públicas", () => {
  it("login e callback são públicos; o app não", () => {
    expect(isPublicPath("/entrar")).toBe(true);
    expect(isPublicPath("/api/session")).toBe(true);
    expect(isPublicPath("/entrar/link")).toBe(true);
    expect(isPublicPath("/favicon.ico")).toBe(true);
    expect(isPublicPath("/painel")).toBe(false);
    expect(isPublicPath("/imoveis")).toBe(false);
    expect(isPublicPath("/entrarx")).toBe(false);
  });
});

describe("mensagens de erro do banco", () => {
  it("traduz limite, permissão e o resto", () => {
    expect(
      friendlyDbError({
        message: "LIMITE_PLANO: o plano grátis permite 1 imóvel ativo",
      }),
    ).toMatch(/1 imóvel ativo/);
    expect(
      friendlyDbError({
        message: "LIMITE_PLANO: o plano grátis permite 1 usuário",
      }),
    ).toMatch(/1 usuário/);
    expect(friendlyDbError({ code: "42501", message: "x" })).toBe(
      "Você não tem permissão para isso nesta conta.",
    );
    expect(
      friendlyDbError({
        message: "new row violates row-level security policy",
      }),
    ).toMatch(/permissão/);
    expect(friendlyDbError({ message: "timeout" })).toBe(
      "Não foi possível salvar. Tente de novo.",
    );
  });
});

describe("destino depois do login", () => {
  it("só aceita caminhos internos", () => {
    expect(safeNext("/imoveis")).toBe("/imoveis");
    expect(safeNext("//evil.com")).toBe("/painel");
    expect(safeNext("https://evil.com")).toBe("/painel");
    expect(safeNext(undefined)).toBe("/painel");
  });
});
