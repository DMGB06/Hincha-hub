import Link from "next/link";
import { SiteFooter } from "@/components/legal/SiteFooter";

type ShellPlaceholderProps = {
  title: string;
  description: string;
  versionHint?: string;
};

export function ShellPlaceholder({
  title,
  description,
  versionHint = "Próximamente",
}: ShellPlaceholderProps) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-8 pt-8">
      <Link
        href="/"
        className="mb-8 text-sm text-[var(--hh-muted)] underline-offset-2 hover:underline"
      >
        ← HINCHA HUB
      </Link>

      <div className="flex flex-1 flex-col justify-center gap-4">
        <h1 className="font-[family-name:var(--font-display)] text-3xl tracking-wide text-[var(--hh-text)]">
          {title}
        </h1>
        <p className="text-[var(--hh-muted)]">{description}</p>
        <p className="text-sm text-[var(--hh-warm)]">{versionHint}</p>
      </div>

      <SiteFooter />
    </main>
  );
}
