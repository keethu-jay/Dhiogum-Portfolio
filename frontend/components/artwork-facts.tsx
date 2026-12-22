import { artworkFacts, artworkNeedsDetails } from "@/backend/artwork";

/** Public caption lines. Missing or placeholder details are left out, with no empty gap. */
export function ArtworkFacts({
  work,
  titleClass = "",
  lineClass = "",
}: {
  work: { title?: string; medium?: string; year?: string };
  titleClass?: string;
  lineClass?: string;
}) {
  const facts = artworkFacts(work);
  if (!facts.title && !facts.medium && !facts.year) return null;

  return (
    <>
      {facts.title ? <p className={titleClass}>{facts.title}</p> : null}
      {facts.medium ? <p className={lineClass}>{facts.medium}</p> : null}
      {facts.year ? <p className={lineClass}>{facts.year}</p> : null}
    </>
  );
}

/** Editor-only mark so unfinished pictures are easy to find. */
export function NeedsDetails({ work, label }: { work: { title?: string; medium?: string; year?: string }; label: string }) {
  if (!artworkNeedsDetails(work)) return null;
  return <span className="rounded-full bg-accent px-2 py-0.5 text-sm font-bold text-accent-foreground">{label}</span>;
}
