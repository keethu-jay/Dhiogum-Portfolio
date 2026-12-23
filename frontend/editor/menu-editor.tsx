"use client";

/** Adds, renames, and removes pages in the site menu. */
import Link from "next/link";
import { useState } from "react";
import type { MenuItem } from "@/backend/menu";
import { editHref } from "@/frontend/editor/edit-href";

const builtInPaths = new Set(["/", "/about", "/inquiries", "/portfolio", "/portfolio/thesis"]);
const chip = "rounded-full border border-[#d7d7d7] bg-[#f6f6f6] px-3 py-1 disabled:opacity-40";

/** Page list inside the Pages popup: order, show or hide, add, and remove. */
export function MenuEditor({
  menu,
  onMenu,
  onSave,
}: {
  menu: MenuItem[];
  onMenu: (items: MenuItem[]) => void;
  /** Tells the top bar what is being written to Supabase. */
  onSave?: (phase: "saving" | "saved" | "error", label: string) => void;
}) {
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const top = menu.filter((item) => item.parent === null);

  async function save(items: MenuItem[]) {
    setPending(true);
    setError("");
    onSave?.("saving", "the menu");
    const response = await fetch("/api/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });
    const body = (await response.json().catch(() => null)) as { error?: string; items?: MenuItem[] } | null;
    setPending(false);

    if (!response.ok || !body?.items) {
      const message = body?.error ?? "The menu could not be saved.";
      setError(message);
      onSave?.("error", message);
      return;
    }

    onMenu(body.items);
    onSave?.("saved", "the menu");
  }

  function setVisible(path: string, visible: boolean) {
    void save(menu.map((item) => (item.path === path ? { ...item, visible } : item)));
  }

  function move(path: string, direction: -1 | 1) {
    const index = top.findIndex((item) => item.path === path);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= top.length) {
      return;
    }

    const order = [...top];
    const [item] = order.splice(index, 1);
    order.splice(nextIndex, 0, item);
    const children = menu.filter((item) => item.parent);
    const flat = order.flatMap((page) => [page, ...children.filter((child) => child.parent === page.path)]);
    void save(flat);
  }

  async function addPage() {
    const name = label.trim();
    setPending(true);
    setError("");
    onSave?.("saving", name);
    const response = await fetch("/api/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: name }),
    });
    const body = (await response.json().catch(() => null)) as { error?: string; path?: string } | null;
    setPending(false);

    if (!response.ok || !body?.path) {
      const message = body?.error ?? "That page could not be added.";
      setError(message);
      onSave?.("error", message);
      return;
    }

    onSave?.("saved", name);
    window.location.assign(editHref(body.path));
  }

  async function remove(path: string) {
    const name = menu.find((item) => item.path === path)?.label ?? "that page";
    setPending(true);
    setError("");
    onSave?.("saving", name);
    const response = await fetch("/api/pages", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path }),
    });
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    setPending(false);

    if (!response.ok) {
      const message = body?.error ?? "That page could not be removed.";
      setError(message);
      onSave?.("error", message);
      return;
    }

    onSave?.("saved", name);

    const here = window.location.pathname.replace(/\/edit$/, "") || "/";
    if (here === path) {
      window.location.assign(editHref("/"));
      return;
    }

    onMenu(menu.filter((item) => item.path !== path));
  }

  return (
    <div className="flex w-80 flex-col gap-3 p-4 text-sm" style={{ color: "#181818" }}>
      <p className="font-bold">Pages in the menu</p>
      <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto">
        {top.map((item, index) => {
          const children = menu.filter((child) => child.parent === item.path);

          return (
            <li key={item.path} className="flex flex-col gap-1">
              <span className="flex items-center gap-1">
                <Link href={editHref(item.path)} className="min-w-0 flex-1 truncate font-bold">
                  {item.label}
                </Link>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.visible}
                  aria-label={`${item.visible ? "Hide" : "Show"} ${item.label} in the menu`}
                  disabled={pending}
                  onClick={() => setVisible(item.path, !item.visible)}
                  className={`${chip} font-bold`}
                >
                  {item.visible ? "Shown" : "Hidden"}
                </button>
                <button type="button" className={chip} disabled={pending || index === 0} onClick={() => move(item.path, -1)} aria-label={`Move ${item.label} earlier`}>
                  ↑
                </button>
                <button
                  type="button"
                  className={chip}
                  disabled={pending || index === top.length - 1}
                  onClick={() => move(item.path, 1)}
                  aria-label={`Move ${item.label} later`}
                >
                  ↓
                </button>
                {builtInPaths.has(item.path) ? null : (
                  <button type="button" className="editor-danger rounded-full px-3 py-1 disabled:opacity-40" disabled={pending} onClick={() => void remove(item.path)} aria-label={`Remove ${item.label}`}>
                    ✕
                  </button>
                )}
              </span>
              {children.map((child) => (
                <span key={child.path} className="flex items-center gap-1 pl-4">
                  <Link href={editHref(child.path)} className="min-w-0 flex-1 truncate font-bold">
                    {child.label}
                  </Link>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={child.visible}
                    aria-label={`${child.visible ? "Hide" : "Show"} ${child.label} in the menu`}
                    disabled={pending}
                    onClick={() => setVisible(child.path, !child.visible)}
                    className={`${chip} font-bold`}
                  >
                    {child.visible ? "Shown" : "Hidden"}
                  </button>
                </span>
              ))}
            </li>
          );
        })}
      </ul>
      <form
        className="flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void addPage();
        }}
      >
        <input
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder="New page name"
          className="min-w-0 flex-1 rounded-full border border-[#d7d7d7] px-3 py-1 text-sm"
        />
        <button type="submit" disabled={pending || label.trim().length === 0} className="editor-ok rounded-full px-3 py-1 text-sm font-bold disabled:opacity-40">
          Add
        </button>
      </form>
      {error ? <p className="text-sm">{error}</p> : null}
    </div>
  );
}
