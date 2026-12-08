/** Fornecedores ficam na conta (orgs/{id}/suppliers) e servem a todos os imóveis. */
export const SUPPLIER_CATS = {
  material: "Material de construção",
  mao_obra: "Mão de obra / empreiteiro",
  instalador: "Instalador (elétrica, hidráulica, gás)",
  marcenaria: "Marcenaria",
  vidracaria: "Vidraçaria e esquadrias",
  marmoraria: "Marmoraria",
  projeto: "Projeto, ART e laudos",
  servicos: "Serviços (limpeza, caçamba, frete)",
  outros: "Outros",
} as const;
export type SupplierCat = keyof typeof SUPPLIER_CATS;

export type Supplier = {
  id: string;
  name: string;
  cat: SupplierCat;
  doc: string;
  phone: string;
  email: string;
  notes: string;
};

export function cleanSupplier(
  raw: Partial<Supplier>,
): Omit<Supplier, "id"> & { id?: string } {
  const name = String(raw.name ?? "")
    .trim()
    .slice(0, 120);
  return {
    ...(raw.id ? { id: String(raw.id).slice(0, 64) } : {}),
    name,
    cat: raw.cat && raw.cat in SUPPLIER_CATS ? raw.cat : "outros",
    doc: String(raw.doc ?? "")
      .trim()
      .slice(0, 30),
    phone: String(raw.phone ?? "")
      .trim()
      .slice(0, 40),
    email: String(raw.email ?? "")
      .trim()
      .slice(0, 120),
    notes: String(raw.notes ?? "").slice(0, 2000),
  };
}
