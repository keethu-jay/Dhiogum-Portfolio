"use client";

/** Keeps one broken block from blanking the whole page. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background px-6 text-center text-foreground">
      <h1 className="font-display text-4xl font-bold text-line">This page could not be shown.</h1>
      <p className="max-w-md text-lg text-muted">Try again, or go back to the home page.</p>
      <button type="button" className="site-button bg-accent text-accent-foreground" onClick={() => reset()}>
        Try again
      </button>
    </main>
  );
}
