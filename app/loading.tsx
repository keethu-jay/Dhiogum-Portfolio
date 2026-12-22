import { defaultSiteCopy } from "@/backend/site-words";

/** Shown while a public page is still reading its saved words and pictures. */
export default function Loading() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-6 text-foreground">
      <p className="font-display text-xl font-bold">{defaultSiteCopy.loadingLabel}</p>
    </main>
  );
}
