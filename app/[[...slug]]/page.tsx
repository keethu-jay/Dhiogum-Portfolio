import { pathFromSegments } from "@/backend/pages";
import {
  PublishedPage,
  publishedMetadata,
} from "@/frontend/components/published-page";

/**
 * Every public address lands here: /, /about, /portfolio, and /inquiries.
 * The address decides which saved page to show.
 * force-dynamic means a published change shows up on the next visit.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  return publishedMetadata(pathFromSegments(slug));
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  return <PublishedPage path={pathFromSegments(slug)} />;
}

export const dynamic = "force-dynamic";
