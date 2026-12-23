/** Words that repeat on every page. This file has no secrets and can load in the browser. */

export const contactIcons = ["mail", "instagram", "phone", "link", "none"] as const;
export type ContactIcon = (typeof contactIcons)[number];

export type ContactLine = {
  id: string;
  text: string;
  href: string;
  icon: ContactIcon;
};

/** Saved icon, or a guess from the line id and address when an older row has none. */
export function contactIconOf(line: { id?: string; href?: string; icon?: unknown }): ContactIcon {
  if (typeof line.icon === "string" && (contactIcons as readonly string[]).includes(line.icon)) {
    return line.icon as ContactIcon;
  }
  const href = typeof line.href === "string" ? line.href : "";
  if (line.id === "email" || /^mailto:/i.test(href)) return "mail";
  if (line.id === "instagram" || /instagram\.com/i.test(href)) return "instagram";
  if (/^tel:/i.test(href)) return "phone";
  if (href.trim()) return "link";
  return "none";
}

export type ContactBox = {
  width: number;
  height: number;
};

export type ContactPage = "about" | "inquiries";

export type ContactLook = {
  box: ContactBox | null;
  background: string | null;
};

export type ContactLooks = Record<ContactPage, ContactLook>;

export const defaultContactLooks: ContactLooks = {
  about: { box: null, background: null },
  inquiries: { box: null, background: null },
};

export type SiteCopy = {
  name: string;
  menuLabel: string;
  contactTitle: string;
  email: string;
  instagram: string;
  contactLines: ContactLine[];
  contactBox: ContactBox | null;
  contactLooks: ContactLooks;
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
  closeLabel: string;
  closeMenu: string;
  previousPicture: string;
  nextPicture: string;
  viewDetails: string;
  addPicture: string;
  noPictures: string;
  loadingLabel: string;
  notFoundTitle: string;
  notFoundBody: string;
  notFoundHome: string;
  errorTitle: string;
  errorBody: string;
  errorRetry: string;
  desktopOnly: string;
  carouselLabel: string;
  defaultDescription: string;
  openPicture: string;
  cropPicture: string;
  deletePicture: string;
  editPicture: string;
  portfolioTitle: string;
  artworkFallback: string;
  emailNotSetup: string;
  emailConnected: string;
  emailChecking: string;
  saveLabel: string;
  savingLabel: string;
  savedLabel: string;
  titleField: string;
  mediumField: string;
  yearField: string;
  picturesFailed: string;
  addAPicture: string;
  deleteThisPicture: string;
  cropThisPicture: string;
  starThisPicture: string;
  sendAgain: string;
  notSavedYet: string;
  retryLabel: string;
};

/** Fields that are a single phrase, safe for the shared text editor. */
export type SiteWordField = {
  [Key in keyof SiteCopy]: SiteCopy[Key] extends string ? Key : never;
}[keyof SiteCopy];

const defaultEmail = "dhiogoceramics@gmail.com";
const defaultInstagram = "dhiogum_arts";

function linesFrom(email: string, instagram: string): ContactLine[] {
  return [
    { id: "email", text: email, href: `mailto:${email}`, icon: "mail" },
    { id: "instagram", text: instagram, href: `https://www.instagram.com/${instagram}`, icon: "instagram" },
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
  contactLooks: defaultContactLooks,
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
  closeLabel: "Close",
  closeMenu: "Close menu",
  previousPicture: "Previous picture",
  nextPicture: "Next picture",
  viewDetails: "View details",
  addPicture: "Add picture",
  noPictures: "No pictures yet.",
  loadingLabel: "Loading…",
  notFoundTitle: "This page is not here.",
  notFoundBody: "The address may be old, or the picture may have been removed.",
  notFoundHome: "Back to the home page",
  errorTitle: "This page could not be shown.",
  errorBody: "Try again, or go back to the home page.",
  errorRetry: "Try again",
  desktopOnly: "Editing is available on a desktop.",
  carouselLabel: "Image carousel",
  defaultDescription: "Paintings, drawings, and prints by Dhiogo Machado.",
  openPicture: "Open",
  cropPicture: "Crop",
  deletePicture: "Delete",
  editPicture: "Edit",
  portfolioTitle: "Portfolio",
  artworkFallback: "Artwork",
  emailNotSetup: "Email is not set up yet.",
  emailConnected: "Email connected",
  emailChecking: "Checking email…",
  saveLabel: "Save",
  savingLabel: "Saving…",
  savedLabel: "Saved",
  titleField: "Title",
  mediumField: "Medium",
  yearField: "Year",
  picturesFailed: "The pictures could not be loaded.",
  addAPicture: "Add a picture",
  deleteThisPicture: "Delete this picture",
  cropThisPicture: "Crop this picture",
  starThisPicture: "Star this picture",
  sendAgain: "Send again",
  notSavedYet: "Not saved yet",
  retryLabel: "Retry",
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
    lines.push({ id, text, href, icon: contactIconOf({ id, href, icon: row.icon }) });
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

function readLook(value: unknown): ContactLook {
  if (!value || typeof value !== "object") return { box: null, background: null };
  const look = value as Partial<ContactLook>;
  const background = typeof look.background === "string" ? look.background.trim().slice(0, 40) : "";
  return {
    box: readBox(look.box),
    background: background.length > 0 ? background : null,
  };
}

function readLooks(value: unknown): ContactLooks {
  const item = value && typeof value === "object" ? (value as Partial<ContactLooks>) : {};
  return {
    about: readLook(item.about),
    inquiries: readLook(item.inquiries),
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
    contactLooks: readLooks(item.contactLooks),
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
    closeLabel: words(item.closeLabel, defaultSiteCopy.closeLabel, 40),
    closeMenu: words(item.closeMenu, defaultSiteCopy.closeMenu, 40),
    previousPicture: words(item.previousPicture, defaultSiteCopy.previousPicture, 40),
    nextPicture: words(item.nextPicture, defaultSiteCopy.nextPicture, 40),
    viewDetails: words(item.viewDetails, defaultSiteCopy.viewDetails, 40),
    addPicture: words(item.addPicture, defaultSiteCopy.addPicture, 40),
    noPictures: words(item.noPictures, defaultSiteCopy.noPictures, 80),
    loadingLabel: words(item.loadingLabel, defaultSiteCopy.loadingLabel, 40),
    notFoundTitle: words(item.notFoundTitle, defaultSiteCopy.notFoundTitle, 80),
    notFoundBody: words(item.notFoundBody, defaultSiteCopy.notFoundBody, 160),
    notFoundHome: words(item.notFoundHome, defaultSiteCopy.notFoundHome, 80),
    errorTitle: words(item.errorTitle, defaultSiteCopy.errorTitle, 80),
    errorBody: words(item.errorBody, defaultSiteCopy.errorBody, 160),
    errorRetry: words(item.errorRetry, defaultSiteCopy.errorRetry, 40),
    desktopOnly: words(item.desktopOnly, defaultSiteCopy.desktopOnly, 80),
    carouselLabel: words(item.carouselLabel, defaultSiteCopy.carouselLabel, 40),
    defaultDescription: words(item.defaultDescription, defaultSiteCopy.defaultDescription, 160),
    openPicture: words(item.openPicture, defaultSiteCopy.openPicture, 40),
    cropPicture: words(item.cropPicture, defaultSiteCopy.cropPicture, 40),
    deletePicture: words(item.deletePicture, defaultSiteCopy.deletePicture, 40),
    editPicture: words(item.editPicture, defaultSiteCopy.editPicture, 40),
    portfolioTitle: words(item.portfolioTitle, defaultSiteCopy.portfolioTitle, 40),
    artworkFallback: words(item.artworkFallback, defaultSiteCopy.artworkFallback, 40),
    emailNotSetup: words(item.emailNotSetup, defaultSiteCopy.emailNotSetup, 80),
    emailConnected: words(item.emailConnected, defaultSiteCopy.emailConnected, 40),
    emailChecking: words(item.emailChecking, defaultSiteCopy.emailChecking, 40),
    saveLabel: words(item.saveLabel, defaultSiteCopy.saveLabel, 40),
    savingLabel: words(item.savingLabel, defaultSiteCopy.savingLabel, 40),
    savedLabel: words(item.savedLabel, defaultSiteCopy.savedLabel, 40),
    titleField: words(item.titleField, defaultSiteCopy.titleField, 40),
    mediumField: words(item.mediumField, defaultSiteCopy.mediumField, 40),
    yearField: words(item.yearField, defaultSiteCopy.yearField, 40),
    picturesFailed: words(item.picturesFailed, defaultSiteCopy.picturesFailed, 80),
    addAPicture: words(item.addAPicture, defaultSiteCopy.addAPicture, 40),
    deleteThisPicture: words(item.deleteThisPicture, defaultSiteCopy.deleteThisPicture, 40),
    cropThisPicture: words(item.cropThisPicture, defaultSiteCopy.cropThisPicture, 40),
    starThisPicture: words(item.starThisPicture, defaultSiteCopy.starThisPicture, 40),
    sendAgain: words(item.sendAgain, defaultSiteCopy.sendAgain, 40),
    notSavedYet: words(item.notSavedYet, defaultSiteCopy.notSavedYet, 40),
    retryLabel: words(item.retryLabel, defaultSiteCopy.retryLabel, 40),
  };
}
