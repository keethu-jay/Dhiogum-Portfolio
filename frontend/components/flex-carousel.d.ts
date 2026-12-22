/** Types for the home reel drawn with WebGL. */
import type { CSSProperties, ReactNode } from "react";

export type FlexCarouselItem = {
  src: string;
  alt?: string;
  title?: string;
  subtitle?: string;
  year?: string;
  crop?: { x: number; y: number; zoom: number };
};

export type FlexCarouselHover = {
  index: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
};

type FlexCarouselProps = {
  items?: FlexCarouselItem[];
  preset?: "liquid" | "ribbon" | "vortex" | "arch";
  intro?: "rise" | "bloom" | "spin" | "deal" | "none";
  fit?: "natural" | "portrait" | "square" | "landscape";
  cardHeight?: number;
  gap?: number;
  radius?: number;
  lensWidth?: number;
  lensHeight?: number;
  tilt?: number;
  roundness?: number;
  bend?: number;
  reach?: number;
  curl?: "twist" | "rise" | "fall";
  dispersion?: number;
  liquid?: number;
  followCursor?: boolean;
  squeeze?: number;
  focusOnClick?: boolean;
  selectOffCenter?: boolean;
  autoplay?: boolean;
  interval?: number;
  startIndex?: number;
  captions?: boolean;
  showCount?: boolean;
  caption?: (item: FlexCarouselItem, index: number) => ReactNode;
  captureWheel?: boolean;
  onChange?: (index: number, item: FlexCarouselItem) => void;
  onSelect?: (index: number, item: FlexCarouselItem) => void;
  onHover?: (hit: FlexCarouselHover | null) => void;
  className?: string;
  style?: CSSProperties;
  carouselLabel?: string;
  emptyLabel?: string;
};

export default function FlexCarousel(props: FlexCarouselProps): JSX.Element;
