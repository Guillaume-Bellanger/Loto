import { lireContexte } from "@/lib/contexte";
import { creerClientServeur } from "@/lib/supabase/server";
import { Arrivees } from "./arrivees";

export const metadata = { title: "Accueil des convives" };

export default async function PageArrivees() {
  const { evenement } = await lireContexte();
  const supabase = await creerClientServeur();
  const { data } = evenement ? await supabase.rpc("liste_arrivees") : { data: [] };
  return <Arrivees evenement={evenement?.nom ?? null} reservations={data ?? []} />;
}
