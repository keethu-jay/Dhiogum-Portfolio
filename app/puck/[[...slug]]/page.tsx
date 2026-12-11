import "@puckeditor/core/puck.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadPage } from "@/backend/load-page";
import { pathFromSegments } from "@/backend/pages";
import { Editor } from "@/frontend/editor/editor";

/**
 * The editor screen. Visitors do not open this address themselves.
 * proxy.ts rewrites /about/edit (and the other pages) to this route,
 * so the address bar still ends in /edit.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return { title: `Edit ${pathFromSegments(slug)}` };
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const path = pathFromSegments(slug);
  const data = await loadPage(path);

  if (!data) {
    notFound();
  }

  return <Editor path={path} data={data} />;
}

export const dynamic = "force-dynamic";
