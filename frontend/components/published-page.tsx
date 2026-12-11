import { Render } from "@puckeditor/core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadPage } from "@/backend/load-page";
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

  return {
    title: typeof title === "string" && title.length > 0 ? title : "Dhiogo Machado",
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

  return (
    <SiteShell path={path}>
      {path === "/" ? <HomeCarousel /> : null}
      {path === "/portfolio" ? <PortfolioAlbum /> : null}
      {showSavedBlocks(path, blocks) ? <Render config={editorConfig} data={blocks} /> : null}
      {path === "/portfolio/thesis" ? <ThesisSlideshow /> : null}
    </SiteShell>
  );
}
