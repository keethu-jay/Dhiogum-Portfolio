import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findWork } from "@/backend/artwork";

/**
 * A single picture. The back button returns to the home page.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const work = findWork(id);

  return {
    title: work ? `${work.title}, ${work.year}` : "Picture",
  };
}

export default async function WorkPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const work = findWork(id);

  if (!work) {
    notFound();
  }

  return (
    <main className="flex min-h-svh flex-col bg-black text-[#FAF7F2]">
      <div className="p-4 sm:p-6">
        <Link
          href="/"
          className="inline-block border-[3px] border-[#FAF7F2] px-4 py-2 font-display text-lg font-bold"
        >
          Back
        </Link>
      </div>
      <div className="flex flex-1 items-center justify-center px-4 pb-8">
        <img
          src={work.src}
          alt={`${work.title}, ${work.year}`}
          width={work.width}
          height={work.height}
          className="max-h-[calc(100svh-8rem)] w-auto max-w-full object-contain"
        />
      </div>
    </main>
  );
}
