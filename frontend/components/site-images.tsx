"use client";

import { createContext, useContext, type ReactNode } from "react";

export type SiteImage = {
  key: string;
  imageUrl: string;
  alt: string;
  crop: { x: number; y: number; zoom: number } | null;
};

const SiteImagesContext = createContext<SiteImage[]>([]);

/** Server-loaded header and portrait pictures, so the first paint already has them. */
export function SiteImagesProvider({ images, children }: { images: SiteImage[]; children: ReactNode }) {
  return <SiteImagesContext.Provider value={images}>{children}</SiteImagesContext.Provider>;
}

export function useSiteImages() {
  return useContext(SiteImagesContext);
}
