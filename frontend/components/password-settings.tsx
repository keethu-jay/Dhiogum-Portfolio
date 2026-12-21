"use client";

import { FormEvent, useState } from "react";
import { PasswordField } from "@/frontend/components/password-field";

/** A small form for replacing the editor password. */
export function PasswordSettings() {
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const next = String(data.get("next") ?? "");
    const confirm = String(data.get("confirm") ?? "");

    if (next.length < 8) {
      setError("Use at least 8 characters.");
      setSaved(false);
      return;
    }

    if (next !== confirm) {
      setError("The new password and the confirmation do not match.");
      setSaved(false);
      return;
    }

    setPending(true);
    setError("");
    setSaved(false);

    const response = await fetch("/api/edit-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ current: data.get("current"), next }),
    });
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    setPending(false);

    if (!response.ok) {
      setError(body?.error ?? "The password could not be changed.");
      return;
    }

    form.reset();
    setSaved(true);
  }

  return (
      <form onSubmit={onSubmit} className="w-full max-w-sm border-[3px] border-foreground p-6">
        <h1 className="font-display text-3xl font-bold">Password</h1>
        <label className="mt-6 flex flex-col gap-2 text-lg font-bold">
          Current password
          <PasswordField name="current" autoComplete="current-password" />
        </label>
        <label className="mt-4 flex flex-col gap-2 text-lg font-bold">
          New password
          <PasswordField name="next" autoComplete="new-password" minLength={8} />
        </label>
        <label className="mt-4 flex flex-col gap-2 text-lg font-bold">
          Confirm new password
          <PasswordField name="confirm" autoComplete="new-password" minLength={8} />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="site-button mt-6 rounded-full bg-accent px-5 py-3 font-display text-lg font-bold text-accent-foreground disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save password"}
        </button>
        {saved ? (
          <p role="status" className="mt-4 text-base font-bold">
            Password saved.
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="mt-4 text-base font-bold">
            {error}
          </p>
        ) : null}
      </form>
  );
}
