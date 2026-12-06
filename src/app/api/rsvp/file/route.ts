import { NextResponse } from "next/server";
import { buildRsvpCsv, readAllRsvps } from "@/lib/rsvpStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const records = await readAllRsvps();
  const csv = buildRsvpCsv(records);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'inline; filename="Irya-Birthday-RSVPs.csv"',
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
