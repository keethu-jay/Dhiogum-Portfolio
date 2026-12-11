import type { TextBlockProps } from "@/backend/content-types";
import { PageSection } from "@/frontend/components/page-section";

/** A heading and a paragraph. The heading can be the page title or a smaller section title. */
export function TextBlock({ heading, body, level }: TextBlockProps) {
  return (
    <PageSection>
      {level === "page" ? (
        <h1 className="font-display text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
          {heading}
        </h1>
      ) : (
        <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {heading}
        </h2>
      )}
      {body
        .split(/\n\s*\n/)
        .filter((paragraph) => paragraph.trim().length > 0)
        .map((paragraph, index) => (
          <p key={index} className="mt-4 max-w-3xl text-lg leading-8 sm:text-xl sm:leading-9">
            {paragraph.trim()}
          </p>
        ))}
    </PageSection>
  );
}
