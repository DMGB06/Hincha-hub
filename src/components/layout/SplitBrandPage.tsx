import type { ReactNode } from "react";
import { BrandHeroVisual } from "@/components/home/HomeHeroVisual";
import { SiteFooter } from "@/components/legal/SiteFooter";

type SplitBrandPageProps = {
  header: ReactNode;
  children: ReactNode;
  /** Centra el bloque (home / hub). Docs largos también usan el mismo ancho. */
  hero?: { line1: string; line2: string; priority?: boolean };
  /** Si true, el contenido principal se centra verticalmente (home / hub). */
  centerY?: boolean;
};

/**
 * Layout compartido: columna de contenido + imagen en desktop.
 * Padding / ancho unificados para que home y legal se sientan del mismo sistema.
 */
export function SplitBrandPage({
  header,
  children,
  hero,
  centerY = false,
}: SplitBrandPageProps) {
  return (
    <main className="relative flex min-h-dvh w-full flex-col lg:flex-row">
      <div className="flex min-h-dvh w-full flex-1 flex-col lg:w-[54%] lg:max-w-[54%]">
        <div className="hh-page-x pt-6 lg:pt-8">{header}</div>

        <div
          className={`hh-page-x flex flex-1 flex-col py-8 ${
            centerY ? "justify-center" : ""
          }`}
        >
          <div className="hh-page-content mx-auto w-full">{children}</div>
        </div>

        <SiteFooter className="hh-page-x pb-8" />
      </div>

      {hero ? (
        <BrandHeroVisual
          line1={hero.line1}
          line2={hero.line2}
          priority={hero.priority}
        />
      ) : null}
    </main>
  );
}
