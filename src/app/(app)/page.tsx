import Link from "next/link";
import { exigerMembre } from "@/lib/auth";

type Entree = { href: string; titre: string; detail: string; bureau?: boolean; bientot?: boolean };

const ENTREES: Entree[] = [
  { href: "/remise", titre: "Remise des lots", detail: "Scanner ou saisir le code d'une enveloppe" },
  { href: "/tableau-de-bord", titre: "Tableau de bord", detail: "Lots reçus, enveloppes imprimées et remises" },
  { href: "/loto", titre: "Loto", detail: "Parties, lots à annoncer, vente des cartons" },
  { href: "/buvette", titre: "Buvette", detail: "Caisse, stock et liste de courses" },
  { href: "/repas", titre: "Repas", detail: "Réservations et accueil des convives" },
  { href: "/recompenses", titre: "Récompenses", detail: "Saisir les lots reçus pour la tombola et le loto" },
  { href: "/enveloppes/planche", titre: "Impression", detail: "Planche des papiers à glisser dans les enveloppes", bureau: true },
  { href: "/enveloppes/controle", titre: "Liste de contrôle", detail: "Code, récompense, catégorie, statut", bureau: true },
  { href: "/journal", titre: "Journal", detail: "Toutes les ventes et les repas payés, dans l'ordre", bureau: true },
  { href: "/bilan", titre: "Bilan", detail: "Recettes, lots distribués, exports pour le trésorier", bureau: true },
  { href: "/donateurs", titre: "Donateurs", detail: "Qui a donné quoi, remerciements", bureau: true },
  { href: "/membres", titre: "Membres", detail: "Inviter des bénévoles, gérer les accès", bureau: true },
  { href: "/reglages", titre: "Réglages", detail: "Événement, prix, catégories, formules de cartons", bureau: true },
];

export default async function Accueil({ searchParams }: PageProps<"/">) {
  const membre = await exigerMembre();
  const { raison, bienvenue } = await searchParams;
  const entrees = ENTREES.filter((e) => !e.bureau || membre.role === "bureau");

  return (
    <>
      <h1 className="text-2xl font-bold text-encre">Bonjour {membre.nom}</h1>
      {bienvenue && (
        <p role="status" className="rounded-bouton bg-ok-fond p-3 text-ok">
          <strong>Bienvenue dans l&apos;équipe !</strong> Pour retrouver l&apos;appli facilement, ajoutez-la à l&apos;écran
          d&apos;accueil de votre téléphone (sur iPhone : Partager, puis « Sur l&apos;écran d&apos;accueil » ; sur Android : menu ⋮, puis
          « Ajouter à l&apos;écran d&apos;accueil »). Restez connecté : vous n&apos;aurez pas de code à saisir sur ce téléphone.
        </p>
      )}
      {raison === "bureau" && (
        <p role="alert" className="rounded-bouton bg-alerte-fond p-3 font-bold text-alerte">
          Cette page est réservée au bureau.
        </p>
      )}
      <nav aria-label="Menu principal">
        <ul className="grid gap-3 sm:grid-cols-2">
          {entrees.map((e) => (
            <li key={e.href}>
              {e.bientot ? (
                <div className="flex min-h-24 flex-col justify-center rounded-bouton border-2 border-dashed border-trait p-4 text-doux">
                  <span className="text-lg font-bold">{e.titre}</span>
                  <span>Bientôt disponible</span>
                </div>
              ) : (
                <Link
                  href={e.href}
                  className="flex min-h-24 flex-col justify-center rounded-bouton bg-papier p-4 shadow-[inset_0_0_0_2px_var(--color-trait)] active:bg-fond"
                >
                  <span className="text-lg font-bold text-encre">{e.titre}</span>
                  <span className="text-doux">{e.detail}</span>
                </Link>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
