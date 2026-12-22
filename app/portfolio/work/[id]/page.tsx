import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findStoredWork } from "@/backend/catalog";
import { loadPage } from "@/backend/load-page";
import { readSiteCopy } from "@/backend/site-copy";
import { FramedPicture } from "@/frontend/components/framed-picture";
import { pageLookProps } from "@/frontend/components/page-look";
import { SiteCopyProvider, SiteWords } from "@/frontend/components/site-copy";
import { ViewPing } from "@/frontend/components/view-ping";

const returnPaths = new Set(["/", "/portfolio", "/portfolio/thesis"]);

function backHref(from: string | string[] | undefined) {
  const value = Array.isArray(from) ? from[0] : from;
  return value && returnPaths.has(value) ? value : "/";
}

/**
 * A single picture. Back returns to the page that opened it.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const work = await findStoredWork(id);

  const title = work ? `${work.title}, ${work.year}` : "Picture";
  const description = work ? `${work.title}, ${work.medium}, ${work.year}` : "Picture";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: work ? [{ url: work.src }] : undefined,
    },
  };
}

export default async function WorkPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const { id } = await params;
  const { from } = await searchParams;
  const work = await findStoredWork(id);

  if (!work) {
    notFound();
  }

  const portfolio = await loadPage("/portfolio");
  const appearance = pageLookProps(portfolio?.root.props?.look);
  const copy = await readSiteCopy();

  return (
    <SiteCopyProvider initial={copy}>
    <main className={`flex min-h-svh flex-col bg-background text-foreground ${appearance.className}`} style={appearance.style}>
      <ViewPing />
      <div className="p-4 sm:p-6">
        <Link
          href={backHref(from)}
          className="site-button text-foreground"
        >
          <SiteWords field="backLabel" />
        </Link>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 pb-8 lg:flex-row lg:items-center lg:gap-8 lg:px-10">
        <FramedPicture work={work} maxHeight="calc(100dvh - 12rem)" />
        <div className="flex w-full max-w-xs shrink-0 flex-col gap-3">
          <h1 className="border-[3px] border-muted bg-muted px-4 py-4 font-display text-2xl font-bold leading-tight text-ink">
            {work.title}
          </h1>
          <p className="border-[3px] border-panel bg-panel px-4 py-4 text-xl font-bold">{work.medium}</p>
          <p className="border-[3px] border-accent bg-accent px-4 py-4 text-xl font-bold text-accent-foreground">{work.year}</p>
        </div>
      </div>
    </main>
    </SiteCopyProvider>
  );
}
