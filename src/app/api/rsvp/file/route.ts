import { NextResponse } from "next/server";
import { isAuthorizedHostRequest } from "@/lib/auth";
import { buildRsvpCsv, readAllRsvps } from "@/lib/rsvpStore";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  if (!isAuthorizedHostRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Invalid or missing access code." },
      { status: 401 }
    );
  }

  const records = await readAllRsvps();
  const csv = buildRsvpCsv(records);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'inline; filename="Irya-Birthday-RSVPs.csv"',
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
