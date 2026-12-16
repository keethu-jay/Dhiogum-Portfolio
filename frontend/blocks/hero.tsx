import Link from "next/link";
import type { HeroProps } from "@/backend/content-types";
import { LiveText } from "@/frontend/components/inline-text";
import { PageSection } from "@/frontend/components/page-section";

/** Opening block: a small label, a large title, a short summary, and one link. */
export function Hero({
  eyebrow,
  title,
  summary,
  buttonLabel,
  buttonHref,
  editing,
}: HeroProps & { editing?: (patch: Partial<HeroProps>) => void }) {
  return (
    <PageSection className="py-20 sm:py-28">
      {eyebrow || editing ? (
        <LiveText
          as="p"
          text={eyebrow}
          onCommit={editing ? (value) => editing({ eyebrow: value }) : undefined}
          className="text-base font-bold uppercase tracking-[0.18em]"
        />
      ) : null}
      <LiveText
        as="h1"
        text={title}
        onCommit={editing ? (value) => editing({ title: value }) : undefined}
        className="mt-4 block max-w-3xl font-display text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl"
      />
      {summary || editing ? (
        <LiveText
          as="p"
          text={summary}
          onCommit={editing ? (value) => editing({ summary: value }) : undefined}
          className="mt-6 block max-w-xl whitespace-pre-wrap text-xl leading-9 text-muted"
        />
      ) : null}
      {buttonLabel || editing ? (
        <Link
          href={buttonHref || "/"}
          onClick={editing ? (event) => event.preventDefault() : undefined}
          className="mt-8 inline-flex bg-accent px-6 py-3.5 text-lg font-bold text-accent-foreground"
        >
          <LiveText text={buttonLabel} onCommit={editing ? (value) => editing({ buttonLabel: value }) : undefined} />
        </Link>
      ) : null}
      {editing ? (
        <LiveText as="p" text={buttonHref} onCommit={(value) => editing({ buttonHref: value })} className="mt-2 block text-sm underline" />
      ) : null}
    </PageSection>
  );
}
