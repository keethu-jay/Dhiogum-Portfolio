/** Settings page: sign in, then viewers, inquiries, and the editor password. */
import type { Metadata } from "next";
import { editorIsSignedIn } from "@/backend/editor-auth";
import { listInquiries, readMailMode } from "@/backend/inquiry-log";
import { readSiteCopy } from "@/backend/site-copy";
import { readViewerLog } from "@/backend/viewers";
import { EditLogin } from "@/frontend/components/edit-login";
import { SettingsScreen } from "@/frontend/components/settings-screen";

export const metadata: Metadata = { title: "Settings" };

const tabs = ["visitors", "inquiries", "password"] as const;

/** Password, visitors, and inquiries. The viewer count is not on the password form. */
export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  if (!(await editorIsSignedIn())) {
    return <EditLogin next="/settings" />;
  }

  const { tab } = await searchParams;
  const open = tabs.find((item) => item === tab) ?? "visitors";

  return <SettingsScreen key={open} tab={open} viewers={await readViewerLog()} inquiries={await listInquiries()} mailMode={await readMailMode()} copy={await readSiteCopy()} />;
}

export const dynamic = "force-dynamic";
