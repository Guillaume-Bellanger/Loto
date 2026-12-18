import "server-only";
import { creerClientServeur } from "@/lib/supabase/server";

/** URLs signées (1 heure) pour afficher des photos du bucket privé. */
export async function urlsPhotos(chemins: (string | null)[]): Promise<Map<string, string>> {
  const valides = [...new Set(chemins.filter((c): c is string => Boolean(c)))];
  if (valides.length === 0) return new Map();
  const supabase = await creerClientServeur();
  const { data } = await supabase.storage.from("photos").createSignedUrls(valides, 3600);
  const urls = new Map<string, string>();
  for (const d of data ?? []) if (d.path && d.signedUrl) urls.set(d.path, d.signedUrl);
  return urls;
}
