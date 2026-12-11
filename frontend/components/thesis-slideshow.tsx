"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { thesisWorks } from "@/backend/artwork";

/** The six thesis pictures, crossfading on their own page. */
export function ThesisSlideshow() {
  const [index, setIndex] = useState(0);
  const count = thesisWorks.length;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % count);
    }, 4200);

    return () => window.clearInterval(timer);
  }, [count]);

  function step(direction: -1 | 1) {
    setIndex((current) => (current + direction + count) % count);
  }

  return (
    <section className="bg-black px-4 py-8 sm:px-8 sm:py-12">
      <div className="relative mx-auto h-[68svh] min-h-[320px] max-w-5xl">
        {thesisWorks.map((work, itemIndex) => {
          const active = itemIndex === index;

          return (
            <Link
              key={work.id}
              href={`/portfolio/work/${work.id}`}
              aria-hidden={!active}
              tabIndex={active ? 0 : -1}
              className={`absolute inset-0 flex items-center justify-center transition-opacity duration-700 ${
                active ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            >
              <img
                src={work.src}
                alt={`${work.title}, ${work.year}`}
                width={work.width}
                height={work.height}
                className="max-h-full w-auto max-w-full object-contain"
              />
            </Link>
          );
        })}
      </div>
      <div className="mx-auto mt-6 flex max-w-5xl items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => step(-1)}
          className="border-[3px] border-foreground px-4 py-2 font-display text-lg font-bold"
        >
          Previous
        </button>
        <p className="min-w-16 text-center text-lg font-bold">
          {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
        </p>
        <button
          type="button"
          onClick={() => step(1)}
          className="border-[3px] border-foreground px-4 py-2 font-display text-lg font-bold"
        >
          Next
        </button>
      </div>
    </section>
  );
}
