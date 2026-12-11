"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { portfolioWorks } from "@/backend/artwork";
import bench from "@/frontend/components/Firefly_RemoveBackground.png";
import FlexCarousel from "@/frontend/components/flex-carousel";
import { useHomeView } from "@/frontend/components/home-view";

/** The home page row. Captions stay as placeholders until real titles are added. */
const items = portfolioWorks.map((work) => ({
  src: work.src,
  alt: work.title,
  title: `${work.title}, ${work.year}`,
  subtitle: work.medium,
}));

/**
 * Opaque pixels sit left of the image center. These ratios put that
 * painted part on the page center, not the transparent canvas.
 */
const benchOpaque = {
  x: 152 / 470,
  y: 285 / 411,
};

/** Faint arrows over the reel until the first drag or scroll. */
function ScrollHint() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const host = document.querySelector(".flex-carousel");
    if (!host) {
      return;
    }

    const hide = () => setVisible(false);
    host.addEventListener("pointerdown", hide);
    host.addEventListener("wheel", hide, { passive: true });
    host.addEventListener("keydown", hide);

    return () => {
      host.removeEventListener("pointerdown", hide);
      host.removeEventListener("wheel", hide);
      host.removeEventListener("keydown", hide);
    };
  }, []);

  if (!visible) {
    return null;
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-between px-4" aria-hidden="true">
      <span className="reel-scroll-hint reel-scroll-hint-left">←</span>
      <span className="reel-scroll-hint reel-scroll-hint-right">→</span>
    </div>
  );
}

function Reel({
  tilt,
  captions = true,
  onIndex,
}: {
  tilt?: number;
  captions?: boolean;
  onIndex?: (index: number) => void;
}) {
  const router = useRouter();

  return (
    <div className="relative h-full">
      <FlexCarousel
        items={items}
        preset="liquid"
        intro="rise"
        cardHeight={captions ? 0.46 : 0.62}
        gap={12}
        squeeze={0.2}
        tilt={tilt}
        focusOnClick={false}
        captions={captions}
        onChange={(index) => onIndex?.(index)}
        onSelect={(index) => {
          const work = portfolioWorks[index];
          if (work) router.push(`/portfolio/work/${work.id}`);
        }}
      />
      <ScrollHint />
    </div>
  );
}

/** Two home prototypes. Both sit on black. */
export function HomeCarousel() {
  const { view } = useHomeView();
  const [index, setIndex] = useState(0);
  const work = portfolioWorks[index] ?? portfolioWorks[0];
  const count = String(portfolioWorks.length).padStart(2, "0");
  const current = String(index + 1).padStart(2, "0");

  if (view === "contrast") {
    return (
      <section className="flex min-h-0 flex-1 items-center overflow-hidden bg-black">
        <div className="w-full" style={{ height: "72%" }}>
          <Reel tilt={0} />
        </div>
      </section>
    );
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden bg-black">
      <div className="min-h-0 w-full flex-1">
        <Reel captions={false} onIndex={setIndex} />
      </div>
      <div className="z-30 shrink-0 bg-black px-4 py-2 text-center text-[#FAF7F2]">
        <p className="font-display text-xl font-bold leading-none sm:text-2xl">{work.title}</p>
        <p className="mt-1 text-base leading-tight">{work.year}</p>
        <p className="text-base leading-tight">{work.medium}</p>
        <p className="mt-1 text-sm tracking-wide">
          {current} / {count}
        </p>
      </div>
      <div className="relative h-24 shrink-0 overflow-hidden">
        <img
          src={bench.src}
          alt=""
          width={bench.width}
          height={bench.height}
          className="pointer-events-none absolute w-[min(22rem,78%)] select-none"
          style={{
            left: "50%",
            bottom: 0,
            transform: `translate(-${benchOpaque.x * 100}%, ${(1 - benchOpaque.y) * 100}%)`,
            filter: "brightness(0) invert(1)",
            opacity: 0.92,
          }}
        />
      </div>
    </section>
  );
}
