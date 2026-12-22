import type { AnnouncementProps } from "@/backend/content-types";
import { LiveText } from "@/frontend/components/inline-text";
import { PageSection } from "@/frontend/components/page-section";

function safeImage(src: string) {
  return src.startsWith("/") || src.startsWith("https://") || src.startsWith("http://");
}

/** A post the editor can place on any page: writing, a photo with words, or a wide banner. */
export function Announcement({
  title,
  date,
  body,
  image,
  layout,
  editing,
}: AnnouncementProps & { editing?: (patch: Partial<AnnouncementProps>) => void }) {
  const src = safeImage(image) ? image : "";
  const copy = (
    <div>
      {date || editing ? (
        <LiveText
          as="p"
          text={date}
          onCommit={editing ? (value) => editing({ date: value }) : undefined}
          className="text-base font-bold uppercase tracking-[0.14em] text-muted"
        />
      ) : null}
      {title || editing ? (
        <LiveText
          as="h2"
          text={title}
          onCommit={editing ? (value) => editing({ title: value }) : undefined}
          className="mt-2 block font-display text-3xl font-bold leading-tight sm:text-4xl"
        />
      ) : null}
      {body || editing ? (
        <LiveText
          as="p"
          text={body}
          onCommit={editing ? (value) => editing({ body: value }) : undefined}
          className="mt-3 block whitespace-pre-wrap text-lg leading-8"
        />
      ) : null}
    </div>
  );

  if (layout === "banner") {
    return (
      <section className="relative w-full bg-line">
        {src ? (
          <img src={src} alt={title || "Announcement"} className="h-48 w-full object-cover sm:h-80" />
        ) : (
          <div className="h-36 w-full sm:h-56" />
        )}
        {title || date ? (
          <div className="absolute inset-x-0 bottom-0 bg-ink/45 px-4 py-4 text-foreground sm:px-8 sm:py-6">
            {date || editing ? (
              <LiveText
                as="p"
                text={date}
                onCommit={editing ? (value) => editing({ date: value }) : undefined}
                className="text-base font-bold uppercase tracking-[0.14em]"
              />
            ) : null}
            {title || editing ? (
              <LiveText
                as="h2"
                text={title}
                onCommit={editing ? (value) => editing({ title: value }) : undefined}
                className="block font-display text-3xl font-bold sm:text-5xl"
              />
            ) : null}
          </div>
        ) : null}
      </section>
    );
  }

  if (layout === "photo") {
    return (
      <PageSection className="py-8 sm:py-12">
        <div className="grid items-center gap-5 sm:grid-cols-2 sm:gap-8">
          {src ? (
            <img src={src} alt={title || "Announcement"} className="w-full border-[3px] border-line object-cover" />
          ) : null}
          {copy}
        </div>
      </PageSection>
    );
  }

  return <PageSection className="py-8 sm:py-12">{copy}</PageSection>;
}
