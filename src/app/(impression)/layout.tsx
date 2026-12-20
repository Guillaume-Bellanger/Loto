import { exigerBureau } from "@/lib/auth";

/** Pages d'impression : sans en-tête, réservées au bureau. */
export default async function LayoutImpression({ children }: LayoutProps<"/">) {
  await exigerBureau();
  return <div className="flex flex-1 flex-col bg-papier">{children}</div>;
}
