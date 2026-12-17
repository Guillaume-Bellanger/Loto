import { lireContexte } from "@/lib/contexte";
import { creerClientServeur } from "@/lib/supabase/server";
import { CaisseCartons } from "./caisse";

export const metadata = { title: "Vente des cartons" };

export default async function PageCartons() {
  const { evenement } = await lireContexte();
  const supabase = await creerClientServeur();
  const { data: formules } = await supabase
    .from("formules_cartons")
    .select("id, nom, nb_cartons, prix_cents")
    .eq("actif", true)
    .order("ordre")
    .order("prix_cents");
  return <CaisseCartons evenement={evenement?.nom ?? null} formules={formules ?? []} />;
}
