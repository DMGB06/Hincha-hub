import Image from "next/image";

type BrandHeroVisualProps = {
  line1?: string;
  line2?: string;
  priority?: boolean;
};

export function BrandHeroVisual({
  line1 = "La barra",
  line2 = "está lista",
  priority = false,
}: BrandHeroVisualProps) {
  return (
    <aside
      className="relative hidden h-dvh w-full shrink-0 overflow-hidden lg:sticky lg:top-0 lg:block lg:w-[46%]"
      aria-hidden
    >
      <Image
        src="/images/home-hero-bar.webp"
        alt=""
        fill
        priority={priority}
        sizes="46vw"
        className="object-cover object-[center_35%]"
      />
      <div
        className="absolute inset-0 bg-gradient-to-r from-[var(--hh-bg)] via-[var(--hh-bg)]/45 to-transparent"
        aria-hidden
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-[var(--hh-bg)]/90 via-transparent to-[var(--hh-bg)]/30"
        aria-hidden
      />
      <div className="absolute bottom-12 left-10 right-10">
        <p className="hh-font-display text-4xl leading-none tracking-wide text-[var(--hh-text)] drop-shadow-[0_2px_16px_rgba(0,0,0,0.7)] xl:text-5xl">
          {line1}
          <span className="mt-2 block text-[var(--hh-warm)]">{line2}</span>
        </p>
      </div>
    </aside>
  );
}

/** @deprecated use BrandHeroVisual */
export function HomeHeroVisual() {
  return <BrandHeroVisual priority />;
}
