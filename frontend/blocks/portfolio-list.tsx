import Link from "next/link";
import type { PortfolioListProps } from "@/backend/content-types";
import { PageSection } from "@/frontend/components/page-section";

/** A gallery of works. One column for a few large pictures, two columns for the full portfolio. */
export function PortfolioList({
  heading,
  intro,
  columns,
  linkLabel,
  linkHref,
  works = [],
}: PortfolioListProps) {
  return (
    <PageSection className="py-12 sm:py-16">
      {heading ? (
        <h1 className="font-display text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
          {heading}
        </h1>
      ) : null}
      {intro ? (
        <p className="mt-4 max-w-xl whitespace-pre-wrap text-xl leading-9 text-muted">
          {intro}
        </p>
      ) : null}
      {linkLabel && linkHref ? (
        <Link href={linkHref} className="mt-6 inline-block max-w-full font-display text-2xl font-bold leading-snug underline sm:text-3xl">
          {linkLabel}
        </Link>
      ) : null}
      {works.length > 0 ? (
        <ul
          className={`grid gap-x-8 gap-y-12 ${heading || intro || linkLabel ? "mt-10" : ""} ${
            columns === "one" ? "grid-cols-1" : "sm:grid-cols-2"
          }`}
        >
          {works.map((work, index) => (
            <li key={`${work.src}-${index}`}>
              {work.src ? (
                <img
                  src={work.src}
                  alt={work.title}
                  className="h-auto w-full"
                />
              ) : null}
              <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-lg">
                <span className="font-display font-bold">
                  {work.title}, {work.year}
                </span>
                {work.medium ? <span className="text-muted">{work.medium}</span> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-10 text-muted">No works yet.</p>
      )}
    </PageSection>
  );
}
