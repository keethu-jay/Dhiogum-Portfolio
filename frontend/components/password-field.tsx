"use client";

import { useState } from "react";

/** A password box with an eye control that shows or hides the letters. */
export function PasswordField({
  name,
  autoComplete,
  minLength,
}: {
  name: string;
  autoComplete: string;
  minLength?: number;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <span className="flex overflow-hidden rounded-full border-[3px] border-foreground">
      <input
        name={name}
        type={visible ? "text" : "password"}
        required
        minLength={minLength}
        autoComplete={autoComplete}
        className="min-w-0 flex-1 bg-background px-3 py-2 text-lg text-foreground outline-none"
      />
      <button
        type="button"
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        onClick={() => setVisible((current) => !current)}
        className="grid min-h-11 min-w-11 place-items-center px-3 text-foreground"
      >
        {visible ? (
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
            <path
              d="M3 3l18 18M10.5 10.7A3 3 0 0 0 12 15a3 3 0 0 0 2.3-1.1M9.9 5.2A10.8 10.8 0 0 1 12 5c5.5 0 9.5 4.2 11 7-0.6 1.1-1.6 2.4-2.9 3.6M6.1 6.3C4.2 7.6 2.7 9.3 1 12c1.5 2.8 5.5 7 11 7 1.3 0 2.5-.2 3.6-.6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
            <path
              d="M1 12C2.5 9.2 6.5 5 12 5s9.5 4.2 11 7c-1.5 2.8-5.5 7-11 7S2.5 14.8 1 12z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
            <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
        )}
      </button>
    </span>
  );
}
