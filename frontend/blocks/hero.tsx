import Link from "next/link";
import type { HeroProps } from "@/backend/content-types";
import { PageSection } from "@/frontend/components/page-section";

/** Opening block: a small label, a large title, a short summary, and one link. */
export function Hero({
  eyebrow,
  title,
  summary,
  buttonLabel,
  buttonHref,
}: HeroProps) {
  return (
    <PageSection className="py-20 sm:py-28">
      {eyebrow ? (
        <p className="text-base font-bold uppercase tracking-[0.18em]">{eyebrow}</p>
      ) : null}
      <h1 className="mt-4 max-w-3xl font-display text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl">
        {title}
      </h1>
      {summary ? (
        <p className="mt-6 max-w-xl whitespace-pre-wrap text-xl leading-9 text-muted">
          {summary}
        </p>
      ) : null}
      {buttonLabel && buttonHref ? (
        <Link
          href={buttonHref}
          className="mt-8 inline-flex bg-accent px-6 py-3.5 text-lg font-bold text-accent-foreground"
        >
          {buttonLabel}
        </Link>
      ) : null}
    </PageSection>
  );
}
