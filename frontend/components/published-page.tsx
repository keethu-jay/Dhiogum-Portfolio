import { Render } from "@puckeditor/core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadCatalog } from "@/backend/catalog";
import { loadPage } from "@/backend/load-page";
import { loadMenu } from "@/backend/menu";
import { readSiteCopy } from "@/backend/site-copy";
import { SiteCopyProvider } from "@/frontend/components/site-copy";
import { pageLookProps } from "@/frontend/components/page-look";
import { editorConfig } from "@/frontend/editor/config";
import { HomeCarousel } from "@/frontend/components/home-carousel";
import { PortfolioAlbum } from "@/frontend/components/portfolio-album";
import { ThesisSlideshow } from "@/frontend/components/thesis-slideshow";
import { SiteShell } from "@/frontend/components/site-shell";
import type { PageData } from "@/backend/pages";

/**
 * Draws one saved page inside the site header and footer.
 * The browser tab title comes from the page title set in the editor.
 */
export async function publishedMetadata(path: string): Promise<Metadata> {
  const data = await loadPage(path);
  const title = data?.root.props?.title;
  const copy = await readSiteCopy();

  return {
    title: typeof title === "string" && title.length > 0 ? title : copy.name,
  };
}

/** Thesis pictures are the slideshow, so an older saved grid of those pictures is not drawn again. */
function pageForRender(path: string, data: PageData): PageData {
  if (path !== "/portfolio/thesis") {
    return data;
  }

  return {
    ...data,
    content: data.content.filter((block) => block.type !== "PortfolioList"),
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

  const blocks = pageForRender(path, data);
  const menu = await loadMenu();
  const catalog = path === "/" || path === "/portfolio" || path === "/portfolio/thesis" ? await loadCatalog() : [];
  const appearance = pageLookProps(data.root.props?.look);
  const copy = await readSiteCopy();

  return (
    <SiteCopyProvider initial={copy}>
    <SiteShell path={path} menu={menu} className={appearance.className} style={appearance.style}>
      {path === "/" ? <HomeCarousel works={catalog} /> : null}
      {path === "/portfolio" ? <PortfolioAlbum works={catalog} /> : null}
      {path === "/portfolio/thesis" ? (
        <ThesisSlideshow
          works={catalog.filter((item) => item.group === "thesis")}
          kicker={typeof data.root.props?.kicker === "string" ? data.root.props.kicker : copy.thesisKicker}
          title={typeof data.root.props?.title === "string" && data.root.props.title.length > 0 ? data.root.props.title : copy.thesisTitle}
          thumbRatio={typeof data.root.props?.thumbRatio === "string" ? data.root.props.thumbRatio : "4:3"}
          captions={typeof data.root.props?.captions === "string" ? data.root.props.captions : "under"}
        />
      ) : null}
      {showSavedBlocks(path, blocks) ? <Render config={editorConfig} data={blocks} /> : null}
    </SiteShell>
    </SiteCopyProvider>
  );
}
