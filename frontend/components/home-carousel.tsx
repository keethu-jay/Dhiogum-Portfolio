"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { artworkAlt, artworkFacts, artworkNeedsDetails, homeReel, type CatalogWork } from "@/backend/artwork";
import { NeedsDetails } from "@/frontend/components/artwork-facts";
import FlexCarousel, { type FlexCarouselHover, type FlexCarouselItem } from "@/frontend/components/flex-carousel";
import { LiveText } from "@/frontend/components/inline-text";
import { useSiteCopy } from "@/frontend/components/site-copy";
import { ReelActions, useReelEdit } from "@/frontend/editor/reel-edit";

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
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-between px-3 sm:px-4" aria-hidden="true">
      <span className="reel-scroll-hint reel-scroll-hint-left">←</span>
      <span className="reel-scroll-hint reel-scroll-hint-right">→</span>
    </div>
  );
}

/** The home reel, centered on black. It fills the space under the header on any screen size. */
export function HomeCarousel({ works }: { works?: CatalogWork[] }) {
  const router = useRouter();
  const reel = useReelEdit();
  const editing = reel !== null;
  const { copy } = useSiteCopy();
  const [fetched, setFetched] = useState<CatalogWork[]>([]);
  const [loadError, setLoadError] = useState("");
  const [hover, setHover] = useState<FlexCarouselHover | null>(null);
  const hideTimer = useRef<number | null>(null);
  const overMenu = useRef(false);

  useEffect(() => {
    if (editing || works) return;

    let cancel = false;
    fetch("/api/artwork")
      .then((response) => response.json())
      .then((body: { works?: CatalogWork[] }) => {
        if (!cancel && Array.isArray(body.works)) {
          setFetched(body.works);
        }
      })
      .catch(() => {
        if (!cancel) setLoadError(copy.picturesFailed);
      });

    return () => {
      cancel = true;
    };
  }, [copy.picturesFailed, editing, works]);

  useEffect(() => {
    return () => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
  }, []);

  const source = editing && reel ? reel.works : works ?? fetched;
  const focalId = source.find((item) => item.homeFocal)?.id ?? "two-figures";
  const sourceKey = source.map((item) => `${item.id}\t${item.title}\t${item.year}\t${item.medium}\t${item.src}`).join("|");
  const [shown, setShown] = useState<CatalogWork[]>([]);
  const [shownKey, setShownKey] = useState("");
  if (source.length > 0 && shownKey !== `${focalId}:${sourceKey}`) {
    const ids = source.map((item) => item.id).join("|");
    const currentIds = shown.map((item) => item.id).join("|");
    const byId = new Map(source.map((item) => [item.id, item]));
    let next = shown;
    if (shown.length > 0 && ids === currentIds) {
      const updated = shown.map((item) => byId.get(item.id) ?? item);
      const focal = updated.find((item) => item.id === focalId) ?? updated.find((item) => item.homeFocal) ?? updated[0];
      next = !focal || updated[0]?.id === focal.id ? updated : [focal, ...updated.filter((item) => item.id !== focal.id)];
    } else {
      next = homeReel(source);
    }
    setShownKey(`${focalId}:${sourceKey}`);
    setShown(next);
  }

  const items = shown.map((work) => {
    const facts = artworkFacts(work);
    return {
      src: work.src,
      alt: artworkAlt(work),
      title: facts.title,
      subtitle: facts.medium,
      year: facts.year,
      crop: work.crop,
    };
  });

  function showHover(hit: FlexCarouselHover | null) {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    // Moving onto the menu makes the reel report "no hover" a frame later. Ignore that while the pointer is on the menu, and don't slide the menu out from under the pointer.
    if (overMenu.current) return;
    if (hit) {
      // Keep the menu where it first opened. The reel can still drift a little, and a moving menu slips out from under the pointer.
      setHover((current) => (current && current.index === hit.index ? current : hit));
      return;
    }

    hideTimer.current = window.setTimeout(() => {
      if (!overMenu.current) setHover(null);
    }, 280);
  }

  function holdMenu(holding: boolean) {
    overMenu.current = holding;
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    if (!holding) showHover(null);
  }

  const hovered = hover ? shown[hover.index] : null;

  function facts(work: CatalogWork) {
    const row = "flex-carousel__title flex-carousel__facts";
    if (editing && reel) {
      return (
        <span className={row}>
          <LiveText text={work.title} onCommit={(title) => reel.saveCaption(work.id, { title })} className="flex-carousel__line" />
          <LiveText text={work.medium} onCommit={(medium) => reel.saveCaption(work.id, { medium })} className="flex-carousel__subtitle" />
          <LiveText text={work.year} onCommit={(year) => reel.saveCaption(work.id, { year })} className="flex-carousel__subtitle" />
          {artworkNeedsDetails(work) ? <NeedsDetails work={work} label={copy.needsTitle} /> : null}
        </span>
      );
    }

    const facts = artworkFacts(work);
    if (!facts.title && !facts.medium && !facts.year) return <span className={row} />;
    return (
      <span className={row}>
        {facts.title ? <span className="flex-carousel__line">{facts.title}</span> : null}
        {facts.medium ? <span className="flex-carousel__subtitle">{facts.medium}</span> : null}
        {facts.year ? <span className="flex-carousel__subtitle">{facts.year}</span> : null}
      </span>
    );
  }

  if (loadError && source.length === 0) {
    return (
      <section className="flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-background">
        <p className="font-display text-xl font-bold">{loadError}</p>
      </section>
    );
  }

  if (source.length === 0 && (!editing || reel?.ready)) {
    if (!editing) return <p className="sr-only">{copy.noPictures}</p>;
    return (
      <section className="flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-background">
        <p className="font-display text-xl font-bold">{copy.noPictures}</p>
      </section>
    );
  }

  return (
    <section className="flex min-h-0 flex-1 overflow-hidden bg-background">
      <div className="relative h-full min-h-0 w-full">
        <FlexCarousel
          items={items}
          preset="liquid"
          intro="rise"
          cardHeight={0.46}
          gap={12}
          squeeze={0.2}
          tilt={0}
          focusOnClick={false}
          selectOffCenter={editing}
          startIndex={0}
          captions
          carouselLabel={copy.carouselLabel}
          emptyLabel={copy.noPictures}
          showCount={editing}
          caption={(item: FlexCarouselItem) => {
            const work = shown.find((entry) => entry.src === item.src);
            return work ? facts(work) : null;
          }}
          onHover={editing ? showHover : undefined}
          onSelect={(index) => {
            const work = shown[index];
            if (!work) return;
            if (editing && reel) {
              reel.select(work.id);
              return;
            }
            router.push(`/portfolio/work/${work.id}?from=${encodeURIComponent("/")}`);
          }}
        />
        {editing && reel && hover && hovered ? (
          <div
            className="absolute z-30"
            style={{ left: hover.x0, top: Math.max(8, hover.y0 + 8) }}
            onMouseEnter={() => holdMenu(true)}
            onMouseLeave={() => holdMenu(false)}
            onPointerEnter={() => holdMenu(true)}
            onPointerLeave={() => holdMenu(false)}
            onFocus={() => holdMenu(true)}
            onBlur={(event) => {
              const next = event.relatedTarget;
              if (next instanceof Node && event.currentTarget.contains(next)) return;
              holdMenu(false);
            }}
          >
            <ReelActions
              layout="icons"
              pending={reel.pending}
              onAdd={reel.pickFiles}
              onDelete={() => void reel.remove(hovered.id)}
              onCrop={() => reel.select(hovered.id)}
            />
          </div>
        ) : null}
        {items.length > 0 ? <ScrollHint /> : null}
        {editing && shown.some((work) => artworkNeedsDetails(work)) ? (
          <p className="absolute left-3 top-3 z-20 rounded-full bg-accent px-3 py-1 text-sm font-bold text-accent-foreground">
            {copy.needsTitle}: {shown.filter((work) => artworkNeedsDetails(work)).length}
          </p>
        ) : null}
      </div>
    </section>
  );
}
