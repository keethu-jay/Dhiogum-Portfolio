"use client";

import Link from "next/link";
import { MasonryPhotoAlbum, type Photo } from "react-photo-album";
import "react-photo-album/masonry.css";
import { portfolioWorks, thesisWorks } from "@/backend/artwork";

type AlbumPhoto = Photo & {
  id: string;
  title: string;
  year: string;
  medium: string;
};

const photos: AlbumPhoto[] = [...portfolioWorks, ...thesisWorks].map((work) => ({
  key: work.id,
  src: work.src,
  width: work.width,
  height: work.height,
  alt: `${work.title}, ${work.year}`,
  href: `/portfolio/work/${work.id}`,
  id: work.id,
  title: work.title,
  year: work.year,
  medium: work.medium,
}));

/**
 * Portfolio album. The pictures sit in the middle 70% of the page.
 * The side margins use a different color from the album.
 */
export function PortfolioAlbum() {
  return (
    <div className="flex w-full flex-1 items-stretch">
      <div className="w-[15%] shrink-0 bg-[#5C1F10]" aria-hidden="true" />
      <div className="portfolio-album w-[70%] min-w-0 bg-background px-2 py-6 sm:px-4 sm:py-10">
        <MasonryPhotoAlbum
          photos={photos}
          spacing={4}
          padding={0}
          columns={(width) => (width < 480 ? 1 : width < 900 ? 2 : 3)}
          defaultContainerWidth={840}
          sizes={{ size: "70vw" }}
          componentsProps={{
            link: { className: "group" },
            image: { className: "border-[3px] border-foreground" },
          }}
          render={{
            link: (props) => <Link {...props} />,
            extras: (_, { photo }) => (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 bg-foreground/75 px-3 text-center text-background opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
                <p className="font-display text-xl font-bold sm:text-2xl">{photo.title}</p>
                <p className="text-lg font-bold">{photo.year}</p>
                <p className="text-lg font-bold">{photo.medium}</p>
              </div>
            ),
          }}
        />
      </div>
      <div className="w-[15%] shrink-0 bg-[#5C1F10]" aria-hidden="true" />
    </div>
  );
}
