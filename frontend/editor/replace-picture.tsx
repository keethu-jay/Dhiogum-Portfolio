"use client";

import { useState } from "react";
import type { CatalogWork } from "@/backend/artwork";
import { uploadPicture } from "@/frontend/components/artwork-requests";
import { useSiteCopy } from "@/frontend/components/site-copy";
import { noteSaveFailed } from "@/frontend/editor/save-failed";

/** Replaces one artwork picture and keeps the file if the upload fails. */
export function ReplacePicture({ id, onReplaced }: { id: string; onReplaced: (works: CatalogWork[]) => void }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [retry, setRetry] = useState<File | null>(null);
  const { copy } = useSiteCopy();

  async function send(file: File) {
    setPending(true);
    setError("");
    try {
      const saved = await uploadPicture(file, { replaceId: id });
      if (!saved.works) {
        setRetry(file);
        setError(saved.error ?? "The picture could not be stored. It is still here so you can try again.");
        noteSaveFailed();
      } else {
        setRetry(null);
        onReplaced(saved.works);
      }
    } catch {
      setRetry(file);
      setError("The picture could not be stored. It is still here so you can try again.");
      noteSaveFailed();
    }
    setPending(false);
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="cursor-pointer rounded-full border border-[#d7d7d7] px-3 py-2 text-center text-sm font-bold">
        Replace
        <input
          type="file"
          accept="image/*"
          className="hidden"
          disabled={pending}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void send(file);
            event.target.value = "";
          }}
        />
      </label>
      {retry ? (
        <button type="button" className="text-sm underline" onClick={() => void send(retry)} disabled={pending}>
          {copy.retryLabel}
        </button>
      ) : null}
      {error ? <p className="text-sm">{error}</p> : null}
    </div>
  );
}
