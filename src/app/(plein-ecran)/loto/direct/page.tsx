import { lireContexte } from "@/lib/contexte";
import { lireLoto } from "@/lib/donnees-loto";
import { urlsPhotos } from "@/lib/photos";
import { DirectLoto } from "./direct";

export const metadata = { title: "Loto, jour J" };

export default async function PageDirect() {
  const { evenement } = await lireContexte();
  if (!evenement) return <p className="p-6">Aucun événement en cours.</p>;
  const { parties } = await lireLoto(evenement.id);
  const photos = await urlsPhotos(parties.flatMap((p) => p.lots.map((l) => l.photoPath)));
  return (
    <DirectLoto
      evenement={evenement.nom}
      parties={parties.map((p) => ({
        ...p,
        lots: p.lots.map((l) => ({ ...l, photoUrl: l.photoPath ? (photos.get(l.photoPath) ?? null) : null })),
      }))}
    />
  );
}
