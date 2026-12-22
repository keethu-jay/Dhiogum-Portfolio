"use client";

/** Editor for one picture page: title, medium, year, and the framed picture. */
import Link from "next/link";
import { useState } from "react";
import { artworkAlt, artworkNeedsDetails, type CatalogWork } from "@/backend/artwork";
import { NeedsDetails } from "@/frontend/components/artwork-facts";
import type { PageLook } from "@/backend/content-types";
import { FramedPicture } from "@/frontend/components/framed-picture";
import { pageLookProps } from "@/frontend/components/page-look";
import { useSiteCopy } from "@/frontend/components/site-copy";
import { noteSaveFailed } from "@/frontend/editor/save-failed";
import { editHref } from "@/frontend/editor/edit-href";
import { useStayInEditor } from "@/frontend/editor/stay-in-editor";

/** The single picture page, with fields for the title, year, and medium. */
export function ArtworkEditor({
  work,
  look,
  backHref = editHref("/portfolio"),
}: {
  work: CatalogWork;
  look?: PageLook;
  backHref?: string;
}) {
  const [title, setTitle] = useState(work.title);
  const [year, setYear] = useState(work.year);
  const [medium, setMedium] = useState(work.medium);
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);
  const appearance = pageLookProps(look);
  const { copy } = useSiteCopy();
  useStayInEditor();
  const field = "w-full rounded-2xl border-[3px] bg-transparent px-4 py-4 text-xl font-bold outline-none";

  async function save() {
    setPending(true);
    setStatus("");
    const response = await fetch("/api/artwork", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: work.id, title, year, medium }),
    });
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    setPending(false);
    if (!response.ok) noteSaveFailed();
    setStatus(response.ok ? copy.savedLabel : (body?.error ?? copy.notSavedYet));
  }

  return (
    <main className={`flex min-h-svh flex-col bg-background text-foreground ${appearance.className}`} style={appearance.style}>
      <div className="flex items-center gap-3 p-4 sm:p-6">
        <Link
          href={backHref}
          className="inline-block rounded-full border-[3px] border-muted px-4 py-2 font-display text-lg font-bold text-foreground"
        >
          {copy.backLabel}
        </Link>
        <button
          type="button"
          onClick={() => void save()}
          disabled={pending}
          className="rounded-full bg-muted px-4 py-2 font-display text-lg font-bold text-ink disabled:opacity-60"
        >
          {pending ? copy.savingLabel : copy.saveLabel}
        </button>
        {status ? <p className="text-lg font-bold">{status}</p> : null}
        {artworkNeedsDetails({ title, medium, year }) ? <NeedsDetails work={{ title, medium, year }} label={copy.needsTitle} /> : null}
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 pb-8 lg:flex-row lg:items-center lg:gap-8 lg:px-10">
        <FramedPicture work={{ ...work, title, medium, year }} maxHeight="calc(100dvh - 12rem)" alt={artworkAlt({ title, medium, year })} />
        <form
          className="flex w-full max-w-xs shrink-0 flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <label className="text-sm font-bold">
            {copy.titleField}
            <input value={title} onChange={(event) => setTitle(event.target.value)} className={`${field} border-muted bg-muted text-ink`} />
          </label>
          <label className="text-sm font-bold">
            {copy.mediumField}
            <input value={medium} onChange={(event) => setMedium(event.target.value)} className={`${field} border-panel bg-panel`} />
          </label>
          <label className="text-sm font-bold">
            {copy.yearField}
            <input value={year} onChange={(event) => setYear(event.target.value)} className={`${field} border-accent bg-accent text-accent-foreground`} />
          </label>
        </form>
      </div>
    </main>
  );
}
