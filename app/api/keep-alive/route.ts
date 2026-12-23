import { NextResponse } from "next/server";
import { pingDatabase } from "@/backend/keep-alive";

export const dynamic = "force-dynamic";

/** Daily ping. No login, no visitor count, and no site data in the reply. */
export async function GET() {
  const ok = await pingDatabase();
  return NextResponse.json(
    { ok },
    {
      status: ok ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
