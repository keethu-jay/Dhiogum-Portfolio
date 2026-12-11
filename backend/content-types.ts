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

export type Components = {
  Hero: HeroProps;
  TextBlock: TextBlockProps;
  PortfolioList: PortfolioListProps;
  InquirySection: InquiryProps;
};

export type RootProps = {
  title: string;
};

/** Character limits for the inquiry form. The server checks these again. */
export const inquiryLimits = {
  name: 80,
  email: 120,
  message: 2000,
} as const;
