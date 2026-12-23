import { Caisse } from "@/components/caisse";
import { CATEGORIES_PRODUIT, COULEUR_CATEGORIE, NOM_CATEGORIE_PRODUIT, enAlerte } from "@/lib/buvette";
import { lireContexte } from "@/lib/contexte";
import { creerClientServeur } from "@/lib/supabase/server";

export const metadata = { title: "Caisse buvette" };

export default async function PageCaisseBuvette() {
  const { evenement } = await lireContexte();
  const supabase = await creerClientServeur();
  const { data: produits } = evenement
    ? await supabase
        .from("produits")
        .select("id, nom, categorie, prix_cents, stock, seuil_alerte, stock_prevu")
        .eq("evenement_id", evenement.id)
        .eq("actif", true)
        .order("ordre")
        .order("nom")
    : { data: [] };
  const tries = (produits ?? []).toSorted((a, b) => CATEGORIES_PRODUIT.indexOf(a.categorie) - CATEGORIES_PRODUIT.indexOf(b.categorie));
  return (
    <Caisse
      caisse="buvette"
      titre="Caisse buvette"
      retour="/buvette"
      evenement={evenement?.nom ?? null}
      articles={tries.map((p) => ({
        id: p.id,
        nom: p.nom,
        prix_cents: p.prix_cents,
        groupe: NOM_CATEGORIE_PRODUIT[p.categorie],
        bord: COULEUR_CATEGORIE[p.categorie].bord,
        detail: p.stock == null ? undefined : p.stock <= 0 ? "épuisé ?" : `reste ${p.stock}`,
        alerte: enAlerte(p) || (p.stock != null && p.stock <= 0),
      }))}
      aucunArticle="Aucun produit pour cet événement. Le bureau les ajoute dans Buvette."
      modesEnPlus={["offert"]}
    />
  );
}
