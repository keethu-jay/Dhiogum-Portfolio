import type { HyperlinkProps } from "@/backend/content-types";
import { LiveText } from "@/frontend/components/inline-text";
import { PageSection } from "@/frontend/components/page-section";

/** A web address the editor can drop onto a page, plus an optional extra line. */
export function Hyperlink({
  label,
  href,
  note,
  editing,
}: HyperlinkProps & { editing?: (patch: Partial<HyperlinkProps>) => void }) {
  const safe =
    href.startsWith("/") ||
    href.startsWith("https://") ||
    href.startsWith("http://") ||
    href.startsWith("mailto:");

  return (
    <PageSection className="py-6">
      {label || editing ? (
        <a
          href={safe ? href : undefined}
          className="inline-block border-[3px] border-[#C9864A] bg-[#C9864A] px-5 py-3 font-display text-xl font-bold text-[#150C0C]"
          onClick={editing ? (event) => event.preventDefault() : undefined}
        >
          <LiveText text={label} onCommit={editing ? (value) => editing({ label: value }) : undefined} />
        </a>
      ) : null}
      {editing ? (
        <LiveText
          as="p"
          text={href}
          onCommit={(value) => editing({ href: value })}
          className="mt-2 block text-sm underline"
        />
      ) : null}
      {note || editing ? (
        <LiveText
          as="p"
          text={note}
          onCommit={editing ? (value) => editing({ note: value }) : undefined}
          className="mt-3 block max-w-xl text-lg leading-8"
        />
      ) : null}
    </PageSection>
  );
}
