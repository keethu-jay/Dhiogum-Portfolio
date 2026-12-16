"use client";

import { FormEvent, useState } from "react";
import { inquiryLimits, type InquiryProps } from "@/backend/content-types";
import { ContactCard } from "@/frontend/components/contact-card";
import { LiveText } from "@/frontend/components/inline-text";
import { SiteWords } from "@/frontend/components/site-copy";
import { PageSection } from "@/frontend/components/page-section";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The inquiries form. Submit emails the note and can include up to three small pictures. */
export function InquiryForm({
  heading,
  body,
  editing,
}: InquiryProps & { editing?: (patch: Partial<InquiryProps>) => void }) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const ready = name.trim().length > 0 && emailPattern.test(email.trim());

  function onFiles(list: FileList | null) {
    const files = [...(list ?? [])];
    if (files.length > 3) {
      setError("Attach up to 3 pictures.");
      setStatus("error");
      return false;
    }

    if (files.some((file) => file.size > 2_000_000 || !file.type.startsWith("image/"))) {
      setError("Use up to 3 pictures, each smaller than 2 MB.");
      setStatus("error");
      return false;
    }

    setError("");
    if (status === "error") {
      setStatus("idle");
    }
    return true;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editing) return;
    if (!ready) {
      setStatus("error");
      setError("Add your name and a valid email.");
      return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);

    setStatus("sending");
    setError("");

    const response = await fetch("/api/inquiries", {
      method: "POST",
      body: formData,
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
        <LiveText
          as="h1"
          text={heading}
          onCommit={editing ? (value) => editing({ heading: value }) : undefined}
          className="font-display text-4xl font-bold leading-tight tracking-tight text-muted sm:text-6xl"
        />
        <LiveText
          as="p"
          text={body}
          onCommit={editing ? (value) => editing({ body: value }) : undefined}
          className="mt-4 block max-w-md whitespace-pre-wrap text-lg leading-8 text-muted sm:text-xl sm:leading-9"
        />
        <ContactCard className="mt-6 max-w-sm" />
      </div>
      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-4 border-[3px] border-line bg-card p-6 sm:p-8"
      >
        <label className="flex flex-col gap-2 text-lg font-bold">
          <SiteWords field="inquiryName" />
          <input
            name="name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={inquiryLimits.name}
            autoComplete="name"
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-2 text-lg font-bold">
          <SiteWords field="inquiryEmail" />
          <input
            name="email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            maxLength={inquiryLimits.email}
            autoComplete="email"
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-2 text-lg font-bold">
          <SiteWords field="inquiryMessage" />
          <textarea
            name="message"
            maxLength={inquiryLimits.message}
            rows={6}
            className={`resize-y ${fieldClass}`}
          />
        </label>
        <label className="flex flex-col gap-2 text-lg font-bold">
          <SiteWords field="inquiryPictures" />
          <input
            name="files"
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => {
              if (!onFiles(event.target.files)) {
                event.target.value = "";
              }
            }}
            className="text-base"
          />
          <SiteWords field="inquiryPicturesNote" className="text-sm font-medium" />
        </label>
        <button
          type="submit"
          disabled={(!editing && !ready) || status === "sending"}
          className="mt-2 bg-accent px-6 py-3.5 text-lg font-bold text-accent-foreground disabled:opacity-60"
        >
          {status === "sending" ? "Submitting…" : <SiteWords field="inquirySubmit" />}
        </button>
        {status === "sent" ? (
          <p role="status" className="text-lg font-bold">
            Sent.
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
