export function friendlyDbError(
  e: { message?: string; code?: string } | null | undefined,
): string {
  const msg = e?.message ?? "";
  if (msg.includes("LIMITE_PLANO") && msg.includes("usuário"))
    return "O plano grátis permite 1 usuário. Passe para o Pro para convidar a equipe.";
  if (msg.includes("LIMITE_PLANO"))
    return "O plano grátis permite 1 imóvel ativo. Arquive um imóvel vendido ou descartado, ou passe para o Pro.";
  if (e?.code === "42501" || /row-level security|permission denied/.test(msg))
    return "Você não tem permissão para isso nesta conta.";
  return "Não foi possível salvar. Tente de novo.";
}
