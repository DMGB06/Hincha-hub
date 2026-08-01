"use client";

import { AvatarView, type AvatarMotion } from "@/components/avatar/AvatarView";
import type { AvatarCatalog, AvatarLook } from "@/domain/avatar";
import { resolveAvatarLook } from "@/lib/avatar/resolveLook";

type AvatarThumbProps = {
  look?: AvatarLook | null;
  catalog?: AvatarCatalog;
  size?: number;
  className?: string;
  label?: string;
  /** Default soft idle en listas; `none` si preferís estático. */
  motion?: AvatarMotion;
};

/** Avatar compacto para rankings / lobby (lazy vía AvatarView). */
export function AvatarThumb({
  look,
  catalog,
  size = 48,
  className = "",
  label = "Avatar",
  motion = "idle",
}: AvatarThumbProps) {
  return (
    <AvatarView
      look={resolveAvatarLook(look)}
      catalog={catalog}
      size={size}
      className={className}
      label={label}
      motion={motion}
      softIdle
    />
  );
}
