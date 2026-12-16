"use client";

import { useState } from "react";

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

  async function onFile(file: File | undefined) {
    if (!file) {
      return;
    }

    setPending(true);
    setError("");
    const body = new FormData();
    body.set("file", file);
    const response = await fetch("/api/upload", { method: "POST", body });
    const payload = (await response.json().catch(() => null)) as { url?: string; error?: string } | null;
    setPending(false);

    if (!response.ok || !payload?.url) {
      setError(payload?.error ?? "The picture could not be saved.");
      return;
    }

    onChange(payload.url);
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
      {error ? <p className="text-xs">{error}</p> : null}
    </div>
  );
}
