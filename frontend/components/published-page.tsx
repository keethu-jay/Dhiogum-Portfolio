/** Public page renderer: loads the saved page, catalog, menu, and site words. */
import { Render } from "@puckeditor/core";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { loadCatalog } from "@/backend/catalog";
import { readSiteImages } from "@/backend/db/site-images";
import { loadPage } from "@/backend/load-page";
import { loadMenu } from "@/backend/menu";
import { readSiteCopy } from "@/backend/site-copy";
import { SiteCopyProvider } from "@/frontend/components/site-copy";
import { SiteImagesProvider } from "@/frontend/components/site-images";
import { pageLookProps } from "@/frontend/components/page-look";
import { editorConfig } from "@/frontend/editor/config";
import { HomeCarousel } from "@/frontend/components/home-carousel";
import { PortfolioAlbum } from "@/frontend/components/portfolio-album";
import { ThesisSlideshow } from "@/frontend/components/thesis-slideshow";
import { SiteShell } from "@/frontend/components/site-shell";
import { isThesisStatementBlock, type PageData } from "@/backend/pages";

/**
 * Draws one saved page inside the site header and footer.
 * The browser tab title comes from the page title set in the editor.
 */
function pageDescription(data: PageData | null) {
  const block = data?.content.find((item) => item.type === "TextBlock" || item.type === "InquirySection");
  const body = block && "props" in block ? (block.props as { body?: unknown }).body : "";
  if (typeof body === "string" && body.trim()) {
    return body.replace(/\s+/g, " ").trim().slice(0, 160);
  }
  return "";
}

export async function publishedMetadata(path: string): Promise<Metadata> {
  const data = await loadPage(path);
  const title = data?.root.props?.title;
  const copy = await readSiteCopy();
  const pageTitle = typeof title === "string" && title.length > 0 ? title : copy.name;
  const description = pageDescription(data) || copy.defaultDescription;

  return {
    title: pageTitle,
    description,
    openGraph: {
      title: pageTitle,
      description,
    },
  };
}

/** Home and portfolio already have their own layout. Extra blocks show only after someone adds them. */
function showSavedBlocks(path: string, data: PageData) {
  if (path === "/" || path === "/portfolio") {
    return data.content.length > 0;
  }

  return true;
}

export async function PublishedPage({ path }: { path: string }) {
  const data = await loadPage(path);

  if (!data) {
    notFound();
  }

  const blocks = data;
  const menu = await loadMenu();
  const catalog = path === "/" || path === "/portfolio" || path === "/portfolio/thesis" ? await loadCatalog() : [];
  const appearance = pageLookProps(data.root.props?.look);
  const copy = await readSiteCopy();
  const images = await readSiteImages();
  const agent = (await headers()).get("user-agent") ?? "";
  // Phone album is about 70% of a 390px screen. Desktop album is about 70% of 1440px.
  const albumWidth = /Mobile|Android|iPhone/i.test(agent) ? 280 : 980;
  const thesisStatement = path === "/portfolio/thesis" ? data.content.find((item) => isThesisStatementBlock(item)) : undefined;
  const pageBlocks = thesisStatement ? { ...blocks, content: blocks.content.filter((item) => item !== thesisStatement) } : blocks;

  return (
    <SiteCopyProvider initial={copy}>
    <SiteImagesProvider images={images}>
    <SiteShell path={path} menu={menu} className={appearance.className} style={appearance.style}>
      {path === "/" ? (
        <>
          <h1 className="sr-only">{copy.name}</h1>
          <HomeCarousel works={catalog} />
        </>
      ) : null}
      {path === "/portfolio" ? (
        <>
          <h1 className="sr-only">{typeof data.root.props?.title === "string" && data.root.props.title ? data.root.props.title : copy.portfolioTitle}</h1>
          <PortfolioAlbum works={catalog} albumWidth={albumWidth} />
        </>
      ) : null}
      {path === "/portfolio/thesis" ? (
        <ThesisSlideshow
          works={catalog.filter((item) => item.group === "thesis")}
          kicker={typeof data.root.props?.kicker === "string" ? data.root.props.kicker : copy.thesisKicker}
          title={typeof data.root.props?.title === "string" && data.root.props.title.length > 0 ? data.root.props.title : copy.thesisTitle}
          thumbRatio={typeof data.root.props?.thumbRatio === "string" ? data.root.props.thumbRatio : "4:3"}
          captions={typeof data.root.props?.captions === "string" ? data.root.props.captions : "under"}
          statement={thesisStatement ? <Render config={editorConfig} data={{ ...data, content: [thesisStatement] }} /> : null}
        />
      ) : null}
      {showSavedBlocks(path, pageBlocks) ? <Render config={editorConfig} data={pageBlocks} /> : null}
    </SiteShell>
    </SiteImagesProvider>
    </SiteCopyProvider>
  );
}
