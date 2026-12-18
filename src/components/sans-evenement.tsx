import Link from "next/link";

export function SansEvenement({ bureau }: { bureau: boolean }) {
  return (
    <div className="flex flex-col gap-3 rounded-bouton bg-papier p-4">
      <p className="font-bold">Aucun événement en cours.</p>
      {bureau ? (
        <Link href="/reglages" className="bouton">
          Créer l&apos;événement
        </Link>
      ) : (
        <p>Le bureau doit d&apos;abord créer l&apos;événement.</p>
      )}
    </div>
  );
}
