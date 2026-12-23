"use client";

/** Settings tabs for viewers, inquiries, and the editor password. */
import Link from "next/link";
import { useEffect, useState } from "react";
import type { MailMode, StoredInquiry } from "@/backend/inquiry-log";
import type { SiteCopy } from "@/backend/site-words";
import type { ViewerLog } from "@/backend/viewers";
import { PasswordSettings } from "@/frontend/components/password-settings";
import { editHref } from "@/frontend/editor/edit-href";

const tabs = [
  { id: "visitors", label: "Viewers" },
  { id: "inquiries", label: "Inquiries" },
  { id: "password", label: "Password" },
] as const;

type Tab = (typeof tabs)[number]["id"];

/** Settings in the corner: password, visitor numbers, and inquiries. */
export function SettingsScreen({
  tab: opened,
  viewers,
  inquiries,
  mailMode,
  copy,
}: {
  tab: Tab;
  viewers: ViewerLog;
  inquiries: StoredInquiry[];
  mailMode: MailMode;
  copy: SiteCopy;
}) {
  const [tab, setTab] = useState<Tab>(opened);
  const [mode, setMode] = useState(mailMode);
  const [mailError, setMailError] = useState("");
  const [mailCheck, setMailCheck] = useState(copy.emailChecking);
  const [mailOk, setMailOk] = useState<boolean | null>(null);
  const [storage, setStorage] = useState("");
  const [rows, setRows] = useState(inquiries);

  function readStorage() {
    void fetch("/api/storage-usage")
      .then((response) => response.json())
      .then((body: { bytes?: number; limit?: number }) => {
        if (typeof body.bytes !== "number") return;
        const used = (body.bytes / 1_000_000).toFixed(1);
        const limitBytes = typeof body.limit === "number" ? body.limit : 1_000_000_000;
        const limit = limitBytes >= 1_000_000_000 ? `${limitBytes / 1_000_000_000} GB` : `${(limitBytes / 1_000_000).toFixed(0)} MB`;
        setStorage(`${used} MB of ${limit}`);
      })
      .catch(() => undefined);
  }

  useEffect(() => {
    void fetch("/api/email-status")
      .then((response) => response.json())
      .then((body: { ok?: boolean; error?: string }) => {
        setMailOk(Boolean(body.ok));
        setMailCheck(body.ok ? copy.emailConnected : body.error || copy.emailNotSetup);
      })
      .catch(() => {
        setMailOk(false);
        setMailCheck("Email not working: Email could not be checked.");
      });
    readStorage();
  }, [copy.emailConnected, copy.emailNotSetup]);
  const dayTotal = Object.values(viewers.days).reduce((sum, count) => sum + count, 0);
  const days = Object.entries(viewers.days).sort(([a], [b]) => b.localeCompare(a));
  const pages = Object.entries(viewers.pages).sort(([, a], [, b]) => b - a);
  const peak = days.reduce((max, [, count]) => Math.max(max, count), 1);

  async function choose(next: MailMode) {
    setMode(next);
    setMailError("");
    const response = await fetch("/api/inquiry-mail", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: next }),
    });
    if (!response.ok) {
      setMode(mode);
      setMailError("That choice could not be saved.");
    }
  }

  return (
    <main className="min-h-svh bg-background text-foreground">
      <header className="flex items-center justify-between gap-4 border-b-[3px] border-[color:var(--rule)] px-5 py-4">
        <span className="flex items-center gap-4">
          <Link href={editHref("/")} className="font-display text-lg font-bold underline">
            Back to the editor
          </Link>
          <button
            type="button"
            className="font-display text-lg font-bold underline"
            onClick={() => {
              void fetch("/api/edit-logout", { method: "POST" }).then(() => {
                window.location.assign("/");
              });
            }}
          >
            Sign out
          </button>
        </span>
        <nav className="flex flex-wrap justify-end gap-2" aria-label="Settings">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-current={tab === item.id ? "page" : undefined}
              onClick={() => setTab(item.id)}
              className={`rounded-full px-4 py-2 text-sm font-bold ${tab === item.id ? "bg-line text-ink" : "bg-panel text-foreground"}`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>
      <section className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-10">
        <p className="text-sm">
          <span className="font-bold">Email </span>
          <span className={mailOk === false ? "editor-danger rounded px-2 py-0.5" : undefined}>{mailCheck}</span>
        </p>
        {storage ? (
          <p className="text-sm">
            <span className="font-bold">Storage </span>
            {storage}
          </p>
        ) : null}
        {tab === "password" ? <PasswordSettings /> : null}
        {tab === "visitors" ? (
          <>
            <h1 className="font-display text-4xl font-bold">Viewers</h1>
            <p className="font-display text-6xl font-bold text-line">{viewers.count}</p>
            <p className="text-lg font-bold">Unique browsers</p>
            <p className="text-lg">A browser is counted once.</p>
            {viewers.count > dayTotal ? (
              <p className="text-base">Earlier visits were stored only as this total. New visits are listed by day.</p>
            ) : null}
            <h2 className="font-display text-2xl font-bold">By day</h2>
            {days.length === 0 ? <p>No dated visits yet.</p> : null}
            <ul className="flex flex-col gap-2">
              {days.map(([day, count]) => (
                <li key={day} className="grid grid-cols-[7rem_1fr_3rem] items-center gap-3 text-sm">
                  <span>{day}</span>
                  <span className="h-3 rounded-full bg-panel">
                    <span className="block h-3 rounded-full bg-line" style={{ width: `${(count / peak) * 100}%` }} />
                  </span>
                  <span className="text-right font-bold">{count}</span>
                </li>
              ))}
            </ul>
            <h2 className="font-display text-2xl font-bold">First page</h2>
            {pages.length === 0 ? <p>No page notes yet.</p> : null}
            <ul className="flex flex-col gap-1">
              {pages.map(([page, count]) => (
                <li key={page} className="flex justify-between gap-4 text-lg">
                  <span>{page === "/" ? "Home" : page}</span>
                  <span className="font-bold">{count}</span>
                </li>
              ))}
            </ul>
          </>
        ) : null}
        {tab === "inquiries" ? (
          <>
            <h1 className="font-display text-4xl font-bold">Inquiries</h1>
            <fieldset className="flex flex-col gap-3 border-[3px] border-line p-4">
              <legend className="px-2 font-bold">Email</legend>
              <label className="flex items-start gap-3">
                <input type="radio" name="mail" checked={mode === "full"} onChange={() => void choose("full")} />
                <span>Email the whole inquiry, including the message and pictures.</span>
              </label>
              <label className="flex items-start gap-3">
                <input type="radio" name="mail" checked={mode === "notice"} onChange={() => void choose("notice")} />
                <span>Email a short notice to check the inquiry here.</span>
              </label>
              {mailError ? <p>{mailError}</p> : null}
            </fieldset>
            {rows.length === 0 ? <p className="text-lg">No inquiries yet.</p> : null}
            <ul className="flex flex-col gap-4">
              {rows.map((item) => (
                <li key={item.id} className="border-[3px] border-panel p-4">
                  <p className="font-display text-2xl font-bold">{item.name}</p>
                  <p className="text-sm">{item.email}</p>
                  <p className="mt-1 text-sm">{new Date(item.createdAt).toLocaleString()}</p>
                  <p className="mt-1 text-sm">{item.emailStatus === "sent" ? "Email sent" : item.emailStatus === "failed" ? `Email failed${item.emailError ? `: ${item.emailError}` : ""}` : "Email not checked"}</p>
                  {item.emailStatus === "failed" ? (
                    <button
                      type="button"
                      className="mt-2 underline"
                      onClick={() => {
                        void fetch("/api/inquiry-resend", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: item.id }),
                        }).then(async (response) => {
                          if (!response.ok) return;
                          setRows((current) => current.map((row) => (row.id === item.id ? { ...row, emailStatus: "sent", emailError: "" } : row)));
                        });
                      }}
                    >
                      {copy.sendAgain}
                    </button>
                  ) : null}
                  {item.message ? <p className="mt-3 whitespace-pre-wrap text-lg">{item.message}</p> : null}
                  {item.files.length > 0 ? <p className="mt-2 text-sm">Pictures: {item.files.join(", ")}</p> : null}
                  <button
                    type="button"
                    className="editor-danger mt-3 rounded-full px-3 py-1.5 text-sm font-bold"
                    onClick={() => {
                      if (!window.confirm("Delete this message? This cannot be undone.")) return;
                      void fetch("/api/inquiries", {
                        method: "DELETE",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id: item.id }),
                      }).then((response) => {
                        if (!response.ok) return;
                        setRows((current) => current.filter((row) => row.id !== item.id));
                        readStorage();
                      });
                    }}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>
    </main>
  );
}
