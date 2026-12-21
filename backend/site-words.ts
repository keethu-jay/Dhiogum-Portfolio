/** Words that repeat on every page. This file has no secrets and can load in the browser. */

export type ContactLine = {
  id: string;
  text: string;
  href: string;
};

export type ContactBox = {
  width: number;
  height: number;
};

export type SiteCopy = {
  name: string;
  menuLabel: string;
  contactTitle: string;
  email: string;
  instagram: string;
  contactLines: ContactLine[];
  contactBox: ContactBox | null;
  inquiryName: string;
  inquiryEmail: string;
  inquiryMessage: string;
  inquiryPictures: string;
  inquiryPicturesNote: string;
  inquirySubmit: string;
  inquirySubmitting: string;
  inquirySent: string;
  inquiryFailed: string;
  inquiryNeedName: string;
  inquiryTooMany: string;
  inquiryTooBig: string;
  backLabel: string;
  thesisKicker: string;
  thesisTitle: string;
};

/** Fields that are a single phrase, safe for the shared text editor. */
export type SiteWordField = {
  [Key in keyof SiteCopy]: SiteCopy[Key] extends string ? Key : never;
}[keyof SiteCopy];

const defaultEmail = "dhiogoceramics@gmail.com";
const defaultInstagram = "dhiogum_arts";

function linesFrom(email: string, instagram: string): ContactLine[] {
  return [
    { id: "email", text: email, href: `mailto:${email}` },
    { id: "instagram", text: instagram, href: `https://www.instagram.com/${instagram}` },
  ];
}

export const defaultSiteCopy: SiteCopy = {
  name: "Dhiogo Machado",
  menuLabel: "Menu",
  contactTitle: "Contact",
  email: defaultEmail,
  instagram: defaultInstagram,
  contactLines: linesFrom(defaultEmail, defaultInstagram),
  contactBox: null,
  inquiryName: "Name",
  inquiryEmail: "Email",
  inquiryMessage: "Message",
  inquiryPictures: "Pictures",
  inquiryPicturesNote: "Up to 3 pictures, each smaller than 2 MB.",
  inquirySubmit: "Submit",
  inquirySubmitting: "Submitting…",
  inquirySent: "Sent.",
  inquiryFailed: "The message could not be sent.",
  inquiryNeedName: "Add your name and a valid email.",
  inquiryTooMany: "Attach up to 3 pictures.",
  inquiryTooBig: "Use up to 3 pictures, each smaller than 2 MB.",
  backLabel: "Back",
  thesisKicker: "THESIS",
  thesisTitle: "Personal Spaces",
};

function words(value: unknown, fallback: string, max: number) {
  if (typeof value !== "string") return fallback;
  const next = value.replace(/\s+/g, " ").trim().slice(0, max);
  return next.length > 0 ? next : fallback;
}

function readLines(value: unknown, email: string, instagram: string): ContactLine[] {
  if (!Array.isArray(value)) return linesFrom(email, instagram);
  if (value.length === 0) return [];
  const lines: ContactLine[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Partial<ContactLine>;
    const id = typeof row.id === "string" ? row.id.trim().slice(0, 40) : "";
    if (!id) continue;
    const text = typeof row.text === "string" ? row.text.replace(/\s+/g, " ").trim().slice(0, 160) : "";
    const href = typeof row.href === "string" ? row.href.trim().slice(0, 300) : "";
    lines.push({ id, text, href });
    if (lines.length >= 12) break;
  }
  return lines.length > 0 ? lines : linesFrom(email, instagram);
}

function readBox(value: unknown): ContactBox | null {
  if (!value || typeof value !== "object") return null;
  const box = value as Partial<ContactBox>;
  const width = Number(box.width);
  const height = Number(box.height);
  if (!Number.isFinite(width) || !Number.isFinite(height)) return null;
  return {
    width: Math.min(900, Math.max(140, Math.round(width))),
    height: Math.min(900, Math.max(80, Math.round(height))),
  };
}

export function readCopy(value: unknown): SiteCopy {
  const item = value && typeof value === "object" ? (value as Partial<SiteCopy>) : {};
  const email = words(item.email, defaultSiteCopy.email, 120);
  const instagram = words(item.instagram, defaultSiteCopy.instagram, 40).replace(/^@/, "");
  return {
    name: words(item.name, defaultSiteCopy.name, 80),
    menuLabel: words(item.menuLabel, defaultSiteCopy.menuLabel, 40),
    contactTitle: words(item.contactTitle, defaultSiteCopy.contactTitle, 40),
    email,
    instagram,
    contactLines: readLines(item.contactLines, email, instagram),
    contactBox: readBox(item.contactBox),
    inquiryName: words(item.inquiryName, defaultSiteCopy.inquiryName, 40),
    inquiryEmail: words(item.inquiryEmail, defaultSiteCopy.inquiryEmail, 40),
    inquiryMessage: words(item.inquiryMessage, defaultSiteCopy.inquiryMessage, 40),
    inquiryPictures: words(item.inquiryPictures, defaultSiteCopy.inquiryPictures, 40),
    inquiryPicturesNote: words(item.inquiryPicturesNote, defaultSiteCopy.inquiryPicturesNote, 120),
    inquirySubmit: words(item.inquirySubmit, defaultSiteCopy.inquirySubmit, 40),
    inquirySubmitting: words(item.inquirySubmitting, defaultSiteCopy.inquirySubmitting, 40),
    inquirySent: words(item.inquirySent, defaultSiteCopy.inquirySent, 80),
    inquiryFailed: words(item.inquiryFailed, defaultSiteCopy.inquiryFailed, 120),
    inquiryNeedName: words(item.inquiryNeedName, defaultSiteCopy.inquiryNeedName, 80),
    inquiryTooMany: words(item.inquiryTooMany, defaultSiteCopy.inquiryTooMany, 80),
    inquiryTooBig: words(item.inquiryTooBig, defaultSiteCopy.inquiryTooBig, 120),
    backLabel: words(item.backLabel, defaultSiteCopy.backLabel, 40),
    thesisKicker: words(item.thesisKicker, defaultSiteCopy.thesisKicker, 40),
    thesisTitle: words(item.thesisTitle, defaultSiteCopy.thesisTitle, 80),
  };
}
