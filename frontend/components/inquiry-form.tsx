"use client";

import { FormEvent, useState } from "react";
import { inquiryLimits, type InquiryProps } from "@/backend/content-types";
import { PageSection } from "@/frontend/components/page-section";

/** The inquiries form. Messages are sent to /api/inquiries and stored in Supabase. */
export function InquiryForm({ heading, body }: InquiryProps) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    setStatus("sending");
    setError("");

    const response = await fetch("/api/inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: formData.get("name"),
        email: formData.get("email"),
        message: formData.get("message"),
      }),
    });

    const payload = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;

    if (!response.ok) {
      setStatus("error");
      setError(payload?.error ?? "The message could not be sent.");
      return;
    }

    form.reset();
    setStatus("sent");
  }

  const fieldClass =
    "border-[3px] border-line bg-background px-3 py-2.5 text-lg text-foreground outline-none focus:border-accent";

  return (
    <PageSection className="grid gap-8 py-12 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:gap-10 sm:py-24">
      <div>
        <h1 className="font-display text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
          {heading}
        </h1>
        <p className="mt-4 max-w-md whitespace-pre-wrap text-lg leading-8 text-muted sm:text-xl sm:leading-9">
          {body}
        </p>
      </div>
      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-4 border-[3px] border-line bg-card p-6 sm:p-8"
      >
        <label className="flex flex-col gap-2 text-lg font-bold">
          Name
          <input
            name="name"
            required
            maxLength={inquiryLimits.name}
            autoComplete="name"
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-2 text-lg font-bold">
          Email
          <input
            name="email"
            type="email"
            required
            maxLength={inquiryLimits.email}
            autoComplete="email"
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-2 text-lg font-bold">
          Message
          <textarea
            name="message"
            required
            maxLength={inquiryLimits.message}
            rows={6}
            className={`resize-y ${fieldClass}`}
          />
        </label>
        <button
          type="submit"
          disabled={status === "sending"}
          className="mt-2 bg-accent px-6 py-3.5 text-lg font-bold text-accent-foreground disabled:opacity-60"
        >
          {status === "sending" ? "Sending…" : "Send inquiry"}
        </button>
        {status === "sent" ? (
          <p role="status" className="text-lg font-bold">
            Sent. The note is saved with the site.
          </p>
        ) : null}
        {status === "error" ? (
          <p role="alert" className="text-lg font-bold">
            {error}
          </p>
        ) : null}
      </form>
    </PageSection>
  );
}
