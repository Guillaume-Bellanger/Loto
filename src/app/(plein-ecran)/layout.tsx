import { exigerMembre } from "@/lib/auth";

/** Écrans plein écran (stand) : sans en-tête, pour tous les membres. */
export default async function LayoutPleinEcran({ children }: LayoutProps<"/">) {
  await exigerMembre();
  return <div className="flex min-h-dvh flex-1 flex-col">{children}</div>;
}
