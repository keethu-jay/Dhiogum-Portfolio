import { artworkFacts } from "@/backend/artwork";

/** Public caption lines. A blank value is left out, with no empty gap. */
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
