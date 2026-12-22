/**
 * The shape of a page and of an inquiry.
 * Block names here are stored with each saved page, so they need to stay the same
 * or older pages will not know how to draw that block.
 * This file has no secrets. The inquiry form in the browser imports the length limits.
 */

/** Caption fields the editor and the thesis list share. */
export type Artwork = {
  src: string;
  title: string;
  year: string;
  medium: string;
};

/** A picture with the size the masonry album needs. */
export type SizedArtwork = Artwork & {
  id: string;
  width: number;
  height: number;
};

export type HeroProps = {
  eyebrow: string;
  title: string;
  summary: string;
  buttonLabel: string;
  buttonHref: string;
};

export type TextBlockProps = {
  heading: string;
  body: string;
  level: "page" | "section";
  /** Pixel size of the heading. Older pages use level until this is set. */
  headingSize?: number;
  /** Clash Display, Space Grotesk, or Georgia. */
  headingFont?: string;
  /** Hex color for the heading. Empty keeps the page heading color. */
  headingColor?: string;
  /** Keeps the about or thesis layout if the heading words change. */
  layout?: "about" | "thesis";
  /** Set once the block is dragged or resized. Until then it stays in the page flow. */
  x?: number;
  y?: number;
  width?: number;
  height?: number;
};

export type PortfolioListProps = {
  heading: string;
  intro: string;
  columns: "one" | "two";
  linkLabel: string;
  linkHref: string;
  works: Artwork[];
};

export type InquiryProps = {
  heading: string;
  body: string;
};

export type HyperlinkProps = {
  label: string;
  href: string;
  note: string;
};

/** A free text box: drag it, pull a corner to resize, and optionally fill the background. */
export type TextBoxProps = {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  background: string;
};

export type AnnouncementProps = {
  title: string;
  date: string;
  body: string;
  image: string;
  layout: "text" | "photo" | "banner";
};

export type Components = {
  Hero: HeroProps;
  TextBlock: TextBlockProps;
  PortfolioList: PortfolioListProps;
  InquirySection: InquiryProps;
  Hyperlink: HyperlinkProps;
  Announcement: AnnouncementProps;
  TextBox: TextBoxProps;
};

/** Colors and type for one page. Missing values keep the site defaults. */
export type PageLook = {
  background: string;
  foreground: string;
  muted: string;
  accent: string;
  panel: string;
  font: "site" | "serif" | "sans";
};

export type RootProps = {
  title: string;
  /** Short label above the thesis page title. */
  kicker?: string;
  /** Landscape thumbnail ratio for the whole thesis page. */
  thumbRatio?: "4:3" | "3:2" | "16:9";
  /** Captions sit under each thumbnail, or appear on hover. */
  captions?: "under" | "hover";
  look?: PageLook;
};

/** Character limits for the inquiry form. The server checks these again. */
export const inquiryLimits = {
  name: 80,
  email: 120,
  message: 2000,
} as const;
