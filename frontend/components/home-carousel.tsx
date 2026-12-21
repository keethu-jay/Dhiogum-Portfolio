"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { homeReel, type CatalogWork } from "@/backend/artwork";
import FlexCarousel, { type FlexCarouselHover, type FlexCarouselItem } from "@/frontend/components/flex-carousel";
import { LiveText } from "@/frontend/components/inline-text";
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
  const [fetched, setFetched] = useState<CatalogWork[]>([]);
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
          setFetched(body.works.filter((item) => item.group === "portfolio"));
        }
      })
      .catch(() => undefined);

    return () => {
      cancel = true;
    };
  }, [editing, works]);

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

  const items = shown.map((work) => ({
    src: work.src,
    alt: work.title,
    title: work.title,
    subtitle: work.medium,
    year: work.year,
    crop: work.crop,
  }));

  function showHover(hit: FlexCarouselHover | null) {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    // Moving onto the menu makes the reel report "no hover" a frame later. Ignore that while the pointer is on the menu, and don't slide the menu out from under the pointer.
    if (overMenu.current) return;
    if (hit) {
      setHover(hit);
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
          <span className="flex-carousel__line">
            <span>
              <LiveText text={work.title} onCommit={(title) => reel.saveCaption(work.id, { title })} />
              ,
            </span>
            <LiveText text={work.year} onCommit={(year) => reel.saveCaption(work.id, { year })} />
          </span>
          <LiveText text={work.medium} onCommit={(medium) => reel.saveCaption(work.id, { medium })} className="flex-carousel__subtitle" />
        </span>
      );
    }

    return (
      <span className={row}>
        <span className="flex-carousel__line">
          <span>{work.title},</span>
          <span>{work.year}</span>
        </span>
        <span className="flex-carousel__subtitle">{work.medium}</span>
      </span>
    );
  }

  return (
    <section className="flex min-h-0 flex-1 items-center overflow-hidden bg-background">
      <div className="relative h-[72%] min-h-64 w-full">
        {editing && items.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <button
              type="button"
              onClick={() => reel?.pickFiles()}
              className="rounded-full border-[3px] border-muted px-5 py-3 font-display text-xl font-bold"
            >
              Add a picture
            </button>
          </div>
        ) : (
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
        )}
        {editing && reel && hover && hovered ? (
          <div
            className="absolute z-30"
            style={{ left: hover.x0, top: Math.max(8, hover.y0 + 8) }}
            onMouseEnter={() => holdMenu(true)}
            onMouseLeave={() => holdMenu(false)}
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
      </div>
    </section>
  );
}
