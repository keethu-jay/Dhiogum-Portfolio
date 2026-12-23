import type { Data } from "@puckeditor/core";
import type { Components, RootProps } from "@/backend/content-types";
import { artistStatement, thesisStatement } from "@/backend/writing";

/**
 * Every public page, plus the text and pictures shown before anyone publishes a replacement.
 * The editor can add more pages. Those are stored in Supabase. This list is the starter set.
 * Thesis is nested under Portfolio in the menu. parent is that menu parent, or null for a top-level page.
 */

export const sitePages = [
  { path: "/", label: "Home", inNav: true, parent: null },
  { path: "/about", label: "About", inNav: true, parent: null },
  { path: "/inquiries", label: "Inquiries", inNav: true, parent: null },
  { path: "/portfolio", label: "Portfolio", inNav: true, parent: null },
  { path: "/portfolio/thesis", label: "Thesis", inNav: true, parent: "/portfolio" },
] as const;

export type SitePath = (typeof sitePages)[number]["path"];

const sitePaths = new Set<string>(sitePages.map((page) => page.path));

export function isSitePath(path: string): path is SitePath {
  return sitePaths.has(path);
}

/** The catch-all route receives the address as separate pieces. Home arrives as an empty list. */
export function pathFromSegments(segments?: string[]) {
  if (!segments || segments.length === 0) {
    return "/";
  }

  return `/${segments.join("/")}`;
}

export type PageData = Data<Components, RootProps>;

export const starterPages: Record<SitePath, PageData> = {
  "/": {
    root: { props: { title: "Home" } },
    content: [],
  },
  "/about": {
    root: { props: { title: "About" } },
    content: [
      {
        type: "TextBlock",
        props: {
          id: "about-body",
          heading: "Artist Statement",
          level: "page",
          body: artistStatement,
        },
      },
    ],
  },
  "/inquiries": {
    root: { props: { title: "Inquiries" } },
    content: [
      {
        type: "InquirySection",
        props: {
          id: "inquiries-form",
          heading: "Inquiries",
          body: "Questions about a work, a visit, or a commission.",
        },
      },
    ],
  },
  "/portfolio": {
    root: { props: { title: "Portfolio" } },
    content: [],
  },
  "/portfolio/thesis": {
    root: { props: { title: "Personal Spaces" } },
    content: [
      {
        type: "TextBlock",
        props: {
          id: "thesis-statement",
          heading: 'Undergraduate Thesis – "Personal Spaces"',
          level: "page",
          body: thesisStatement,
        },
      },
    ],
  },
};

/** Saved pages from Supabase are untyped JSON. This checks they at least look like a page. */
/** The thesis statement block that belongs under the thesis title. */
export function isThesisStatementBlock(item: { type?: string; props?: { id?: unknown; heading?: unknown } }) {
  if (item.type !== "TextBlock") return false;
  const id = item.props?.id;
  const heading = item.props?.heading;
  return id === "thesis-statement" || (typeof heading === "string" && heading.startsWith("Undergraduate Thesis"));
}

export function isStoredPage(value: unknown): value is PageData {
  if (!value || typeof value !== "object") {
    return false;
  }

  const page = value as PageData;
  return Array.isArray(page.content) && typeof page.root === "object" && page.root !== null;
}
