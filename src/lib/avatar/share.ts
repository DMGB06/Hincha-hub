import type { AvatarLook } from "@/domain/avatar";

/** Texto shareable del hincha (Web Share / clipboard). */
export function buildAvatarShareText(input: {
  alias: string;
  look: AvatarLook;
  scoreLine?: string;
}): string {
  const kit = input.look.kit.number != null ? ` #${input.look.kit.number}` : "";
  const base = `Soy ${input.alias} en HINCHA HUB — hincha ${input.look.hair.id}${kit}`;
  if (input.scoreLine) return `${base}. ${input.scoreLine}`;
  return `${base}. ¡Armá el tuyo!`;
}

export async function shareOrCopyText(text: string): Promise<"shared" | "copied"> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    await navigator.share({ title: "HINCHA HUB", text });
    return "shared";
  }
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return "copied";
  }
  throw new Error("No se pudo compartir en este dispositivo.");
}
