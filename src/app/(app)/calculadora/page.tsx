import { Suspense } from "react";
import { requireOrg } from "@/lib/session";
import { EDIT_ROLES } from "@/lib/backend/validate";
import { StandaloneCalc } from "./StandaloneCalc";

export default function Page() {
  return (
    <Suspense fallback={<p className="c">Carregando…</p>}>
      <Calc />
    </Suspense>
  );
}

async function Calc() {
  const { org } = await requireOrg();
  return (
    <StandaloneCalc
      orgParams={org.params}
      canCreate={EDIT_ROLES.includes(org.role)}
    />
  );
}
