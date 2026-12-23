import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findStoredWork, loadCatalog } from "@/backend/catalog";
import { editorIsSignedIn } from "@/backend/editor-auth";
import { loadPage } from "@/backend/load-page";
import { loadMenu } from "@/backend/menu";
import { readSiteImages } from "@/backend/db/site-images";
import { readSiteCopy } from "@/backend/site-copy";
import { SiteImagesProvider } from "@/frontend/components/site-images";
import { pathFromSegments } from "@/backend/pages";
import { ArtworkEditor } from "@/frontend/components/artwork-editor";
import { SiteCopyProvider } from "@/frontend/components/site-copy";
import { EditLogin } from "@/frontend/components/edit-login";
import { Editor } from "@/frontend/editor/editor";
import { editHref } from "@/frontend/editor/edit-href";

function artworkId(path: string) {
  const match = /^\/portfolio\/work\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(path);
  return match?.[1] ?? null;
}

/**
 * The editor screen. Visitors do not open this address themselves.
 * proxy.ts rewrites /about/edit (and the other pages) to this route,
 * so the address bar still ends in /edit.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return { title: `Edit ${pathFromSegments(slug)}` };
}

function editorReturn(from: string | string[] | undefined) {
  const value = Array.isArray(from) ? from[0] : from;
  if (value === "/" || value === "/portfolio" || value === "/portfolio/thesis") {
    return editHref(value);
  }

  return editHref("/portfolio");
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const { slug } = await params;
  const { from } = await searchParams;
  const path = pathFromSegments(slug);

  if (!(await editorIsSignedIn())) {
    return <EditLogin next={editHref(path)} />;
  }

  const picture = artworkId(path);
  if (picture) {
    const work = await findStoredWork(picture);
    if (!work) {
      notFound();
    }

    const portfolio = await loadPage("/portfolio");
    return (
      <SiteCopyProvider initial={await readSiteCopy()} editable>
        <ArtworkEditor work={work} look={portfolio?.root.props?.look} backHref={editorReturn(from)} />
      </SiteCopyProvider>
    );
  }

  const data = await loadPage(path);

  if (!data) {
    notFound();
  }

  const works = path === "/" || path === "/portfolio" || path === "/portfolio/thesis" ? await loadCatalog() : [];
  return (
    <SiteImagesProvider images={await readSiteImages()}>
      <Editor path={path} data={data} menu={await loadMenu()} copy={await readSiteCopy()} works={works} />
    </SiteImagesProvider>
  );
}

export const dynamic = "force-dynamic";
