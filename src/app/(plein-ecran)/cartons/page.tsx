import { Caisse } from "@/components/caisse";
import { lireContexte } from "@/lib/contexte";
import { etatStockCartons, texteStockCartons } from "@/lib/loto";
import { creerClientServeur } from "@/lib/supabase/server";

export const metadata = { title: "Vente des cartons" };

export default async function PageCartons() {
  const { evenement } = await lireContexte();
  const supabase = await creerClientServeur();
  const [{ data: formules }, { data: restants }] = await Promise.all([
    supabase.from("formules_cartons").select("id, nom, nb_cartons, prix_cents").eq("actif", true).order("ordre").order("prix_cents"),
    supabase.rpc("cartons_restants"),
  ]);
  const stock = etatStockCartons(restants?.[0]?.stock, restants?.[0]?.sortis ?? 0);
  return (
    <Caisse
      caisse="cartons"
      titre="Vente des cartons"
      retour="/loto"
      evenement={evenement?.nom ?? null}
      articles={(formules ?? []).map((f) => ({ id: f.id, nom: f.nom, prix_cents: f.prix_cents, unites: f.nb_cartons }))}
      aucunArticle="Aucune formule de cartons. Le bureau les ajoute dans Réglages, section Formules de cartons."
      unite={["carton", "cartons"]}
      modesEnPlus={["helloasso", "offert"]}
      bandeau={stock ? { texte: texteStockCartons(stock), alerte: stock.alerte } : undefined}
    />
  );
}
