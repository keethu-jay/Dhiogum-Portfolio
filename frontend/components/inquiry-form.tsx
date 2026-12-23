"use client";

import { FormEvent, useState, type ReactNode } from "react";
import { inquiryLimits, type InquiryProps } from "@/backend/content-types";
import { emailPattern } from "@/backend/email-pattern";
import { ContactCard } from "@/frontend/components/contact-card";
import { LiveText } from "@/frontend/components/inline-text";
import { SiteWords, useSiteCopy } from "@/frontend/components/site-copy";
import { PageSection } from "@/frontend/components/page-section";

/** A label focuses the input. In the editor that ends typing, so the words sit in a plain box instead. */
function Field({ editing, children }: { editing: boolean; children: ReactNode }) {
  const className = "flex flex-col gap-2 text-lg font-bold";
  if (editing) return <div className={className}>{children}</div>;
  return <label className={className}>{children}</label>;
}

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
  const { copy } = useSiteCopy();
  const ready = name.trim().length > 0 && emailPattern.test(email.trim());

  function onFiles(list: FileList | null) {
    const files = [...(list ?? [])];
    if (files.length > 3) {
      setError(copy.inquiryTooMany);
      setStatus("error");
      return false;
    }

    if (files.some((file) => file.size > 2_000_000 || !file.type.startsWith("image/"))) {
      setError(copy.inquiryTooBig);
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
      setError(copy.inquiryNeedName);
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
      setError(payload?.error ?? copy.inquiryFailed);
      return;
    }

    form.reset();
    setStatus("sent");
  }

  const fieldClass =
    "w-full min-w-0 max-w-full border-[3px] border-line bg-background px-3 py-2.5 text-lg text-foreground outline-none focus:border-accent";

  return (
    <PageSection className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-8 py-12 @sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] @sm:gap-10 @sm:py-24">
      <div className="min-w-0">
        <LiveText
          as="h1"
          text={heading}
          onCommit={editing ? (value) => editing({ heading: value }) : undefined}
          className="font-display text-4xl font-bold leading-tight tracking-tight text-line sm:text-6xl"
        />
        <LiveText
          as="p"
          text={body}
          onCommit={editing ? (value) => editing({ body: value }) : undefined}
          className="mt-4 block max-w-md whitespace-pre-wrap text-lg leading-8 text-muted sm:text-xl sm:leading-9"
        />
        <ContactCard page="inquiries" className="mt-6 w-full max-w-full self-start sm:w-auto" />
      </div>
      <form
        onSubmit={onSubmit}
        className="flex min-w-0 w-full max-w-full flex-col gap-4 border-[3px] border-line bg-card p-6 sm:p-8"
      >
        {editing ? null : (
          <input name="company" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        )}
        <Field editing={Boolean(editing)}>
          <SiteWords field="inquiryName" />
          <input
            name="name"
            required
            readOnly={Boolean(editing)}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={inquiryLimits.name}
            autoComplete="name"
            className={fieldClass}
          />
        </Field>
        <Field editing={Boolean(editing)}>
          <SiteWords field="inquiryEmail" />
          <input
            name="email"
            type="email"
            required
            readOnly={Boolean(editing)}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            maxLength={inquiryLimits.email}
            autoComplete="email"
            className={fieldClass}
          />
        </Field>
        <Field editing={Boolean(editing)}>
          <SiteWords field="inquiryMessage" />
          <textarea
            name="message"
            readOnly={Boolean(editing)}
            maxLength={inquiryLimits.message}
            rows={6}
            className={`resize-y ${fieldClass}`}
          />
        </Field>
        <Field editing={Boolean(editing)}>
          <SiteWords field="inquiryPictures" />
          {editing ? null : (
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
              className="block w-full min-w-0 max-w-full text-base"
            />
          )}
          <SiteWords field="inquiryPicturesNote" className="text-base font-medium" />
        </Field>
        {editing ? (
          <div className="mt-2 bg-accent px-6 py-3.5 text-lg font-bold text-accent-foreground">
            <SiteWords field="inquirySubmit" />
          </div>
        ) : (
          <button
            type="submit"
            disabled={!ready || status === "sending"}
            className="mt-2 bg-accent px-6 py-3.5 text-lg font-bold text-accent-foreground disabled:opacity-60"
          >
            {status === "sending" ? copy.inquirySubmitting : <SiteWords field="inquirySubmit" />}
          </button>
        )}
        {editing || status === "sent" ? (
          <p role="status" className="text-lg font-bold">
            <SiteWords field="inquirySent" />
          </p>
        ) : null}
        {editing ? (
          <p className="text-lg font-bold">
            <SiteWords field="inquiryFailed" />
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
