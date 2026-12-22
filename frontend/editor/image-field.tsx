"use client";

import { useState } from "react";
import { shrinkPicture } from "@/frontend/components/shrink-picture";
import { useSiteCopy } from "@/frontend/components/site-copy";
import { noteSaveFailed } from "@/frontend/editor/save-failed";

/** Editor control for an update image. A file is stored in Supabase, or a link can be pasted. */
export function ImageField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [retry, setRetry] = useState<File | null>(null);
  const { copy } = useSiteCopy();

  async function onFile(file: File | undefined) {
    if (!file) {
      return;
    }

    setPending(true);
    setError("");
    try {
      const shrunk = await shrinkPicture(file);
      const body = new FormData();
      body.set("file", shrunk.file);
      const response = await fetch("/api/upload", { method: "POST", body });
      const payload = (await response.json().catch(() => null)) as { url?: string; error?: string } | null;
      setPending(false);

      if (!response.ok || !payload?.url) {
        setRetry(file);
        setError(payload?.error ?? "The picture could not be saved. It is still here so you can try again.");
        noteSaveFailed();
        return;
      }
      onChange(payload.url);
      setRetry(null);
    } catch {
      setPending(false);
      setRetry(file);
      setError("The picture could not be saved. It is still here so you can try again.");
      noteSaveFailed();
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <input
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Paste a picture link, or choose a file"
        className="w-full border border-[#ccc] px-2 py-1 text-sm"
      />
      <input
        type="file"
        accept="image/*"
        disabled={pending}
        onChange={(event) => {
          void onFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      {pending ? <p className="text-xs">Uploading…</p> : null}
      {retry ? (
        <button type="button" className="text-left text-xs underline" onClick={() => void onFile(retry)} disabled={pending}>
          {copy.retryLabel}
        </button>
      ) : null}
      {error ? <p className="text-xs">{error}</p> : null}
    </div>
  );
}
