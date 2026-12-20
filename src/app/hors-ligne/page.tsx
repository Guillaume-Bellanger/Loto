export const metadata = { title: "Hors ligne" };

export default function HorsLigne() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold text-encre">Pas de réseau</h1>
      <p>Cette page n&apos;est pas disponible sans connexion. Vérifiez la 4G ou le wifi, puis réessayez.</p>
      <p className="text-doux">Les pages déjà ouvertes récemment restent consultables.</p>
    </main>
  );
}
