import Image from "next/image";
import Link from "next/link";
import { artworkAlt, artworkFacts } from "@/backend/artwork";
import { ArtworkFacts } from "@/frontend/components/artwork-facts";
import type { Artwork, PortfolioListProps } from "@/backend/content-types";
import { LiveText } from "@/frontend/components/inline-text";
import { PageSection } from "@/frontend/components/page-section";

/** A gallery of works. One column for a few large pictures, two columns for the full portfolio. */
export function PortfolioList({
  heading,
  intro,
  columns,
  linkLabel,
  linkHref,
  works = [],
  editing,
}: PortfolioListProps & { editing?: (patch: Partial<PortfolioListProps>) => void }) {
  function writeWork(index: number, patch: Partial<Artwork>) {
    if (!editing) return;
    editing({ works: works.map((work, place) => (place === index ? { ...work, ...patch } : work)) });
  }
  return (
    <PageSection className="py-12 sm:py-16">
      {heading || editing ? (
        <LiveText
          as="h1"
          text={heading}
          onCommit={editing ? (value) => editing({ heading: value }) : undefined}
          className="block font-display text-4xl font-bold leading-tight tracking-tight sm:text-6xl"
        />
      ) : null}
      {intro || editing ? (
        <LiveText
          as="p"
          text={intro}
          onCommit={editing ? (value) => editing({ intro: value }) : undefined}
          className="mt-4 block max-w-xl whitespace-pre-wrap text-xl leading-9 text-muted"
        />
      ) : null}
      {linkLabel || editing ? (
        <Link
          href={linkHref || "/"}
          onClick={editing ? (event) => event.preventDefault() : undefined}
          className="mt-6 inline-block max-w-full font-display text-2xl font-bold leading-snug underline sm:text-3xl"
        >
          <LiveText text={linkLabel} onCommit={editing ? (value) => editing({ linkLabel: value }) : undefined} />
        </Link>
      ) : null}
      {editing ? <LiveText as="p" text={linkHref} onCommit={(value) => editing({ linkHref: value })} className="mt-2 block text-sm underline" /> : null}
      {works.length > 0 ? (
        <ul
          className={`grid gap-x-8 gap-y-12 ${heading || intro || linkLabel ? "mt-10" : ""} ${
            columns === "one" ? "grid-cols-1" : "sm:grid-cols-2"
          }`}
        >
          {works.map((work, index) => (
            <li key={`${work.src}-${index}`}>
              {work.src ? (
                <Image
                  src={work.src}
                  alt={artworkAlt(work)}
                  width={1200}
                  height={900}
                  sizes="(max-width: 640px) 100vw, 50vw"
                  loading={index === 0 ? "eager" : "lazy"}
                  className="h-auto w-full"
                />
              ) : null}
              {editing ? (
              <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-lg">
                <span className="font-display font-bold">
                  <LiveText text={work.title} onCommit={(value) => writeWork(index, { title: value })} />
                  {", "}
                  <LiveText text={work.year} onCommit={(value) => writeWork(index, { year: value })} />
                </span>
                <LiveText text={work.medium} onCommit={(value) => writeWork(index, { medium: value })} className="text-muted" />
              </div>
              ) : artworkFacts(work).title || artworkFacts(work).year || artworkFacts(work).medium ? (
              <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-lg">
                <ArtworkFacts work={work} titleClass="font-display font-bold" lineClass="text-muted" />
              </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-10 text-muted">No works yet.</p>
      )}
    </PageSection>
  );
}
