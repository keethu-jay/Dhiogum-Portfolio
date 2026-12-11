import type { ReactNode } from "react";

/**
 * Shared width and side padding for every block on a page.
 * Pass className when a block needs its own vertical spacing or layout.
 */
export function PageSection({
  className = "py-16",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`mx-auto w-full max-w-5xl px-4 sm:px-6 ${className}`}>
      {children}
    </section>
  );
}
