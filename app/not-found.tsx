import Link from "next/link";

/** Shown when a page or picture address is missing. */
export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background px-6 text-center text-foreground">
      <h1 className="font-display text-4xl font-bold text-line">This page is not here.</h1>
      <p className="max-w-md text-lg text-muted">The address may be old, or the picture may have been removed.</p>
      <Link href="/" className="site-button bg-accent text-accent-foreground">
        Back to the home page
      </Link>
    </main>
  );
}
