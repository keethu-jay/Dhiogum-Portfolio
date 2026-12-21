"use client";

import { FormEvent, useState } from "react";
import { PasswordField } from "@/frontend/components/password-field";

/** Asks for the editor password, then reloads the page that was locked. */
export function EditLogin({ next }: { next: string }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get("password");
    setPending(true);
    setError("");

    const response = await fetch("/api/edit-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    setPending(false);

    if (!response.ok) {
      setError(body?.error ?? "That password is not right.");
      return;
    }

    window.location.assign(next);
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-6 text-foreground">
      <form onSubmit={onSubmit} className="w-full max-w-sm border-[3px] border-foreground p-6">
        <h1 className="font-display text-3xl font-bold">Edit</h1>
        <label className="mt-6 flex flex-col gap-2 text-lg font-bold">
          Password
          <PasswordField name="password" autoComplete="current-password" />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="site-button mt-6 rounded-full bg-accent px-5 py-3 font-display text-lg font-bold text-accent-foreground disabled:opacity-60"
        >
          {pending ? "Checking…" : "Continue"}
        </button>
        {error ? (
          <p role="alert" className="mt-4 text-base font-bold">
            {error}
          </p>
        ) : null}
      </form>
    </main>
  );
}
