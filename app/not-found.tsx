import Link from "next/link";
import { readSiteCopy } from "@/backend/site-copy";

/** Shown when a page or picture address is missing. */
export default async function NotFound() {
  const copy = await readSiteCopy();
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background px-6 text-center text-foreground">
      <h1 className="font-display text-4xl font-bold text-line">{copy.notFoundTitle}</h1>
      <p className="max-w-md text-lg text-muted">{copy.notFoundBody}</p>
      <Link href="/" className="site-button bg-accent text-accent-foreground">
        {copy.notFoundHome}
      </Link>
    </main>
  );
}
