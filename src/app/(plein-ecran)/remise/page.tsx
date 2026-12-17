import { lireContexte } from "@/lib/contexte";
import { EcranRemise } from "./ecran";
import { dernieresRemises } from "./actions";

export const metadata = { title: "Remise des lots" };

export default async function PageRemise() {
  const { evenement, categories } = await lireContexte();
  const historique = await dernieresRemises();
  return (
    <EcranRemise
      evenement={evenement?.nom ?? null}
      lettres={categories.map((c) => c.lettre).sort()}
      historiqueInitial={historique}
    />
  );
}
