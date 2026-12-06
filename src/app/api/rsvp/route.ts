import { NextResponse } from "next/server";
import { appendRsvp, readAllRsvps } from "@/lib/rsvpStore";
import type { RsvpPayload, RsvpRecord } from "@/types/rsvp";

export const dynamic = "force-dynamic";

function formatPhoenixTimestamp(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Phoenix",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(date);
}

export async function GET() {
  const records = await readAllRsvps();
  return NextResponse.json({
    ok: true,
    count: records.length,
    rsvps: records,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<RsvpPayload>;
    const guestName = String(body.guestName ?? "").trim();
    const attending = body.attending;

    if (!guestName) {
      return NextResponse.json(
        { ok: false, error: "Guest name is required." },
        { status: 400 }
      );
    }

    if (attending !== "Yes, we'll be there!" && attending !== "Sorry, can't make it") {
      return NextResponse.json(
        { ok: false, error: "Please select whether you will be attending." },
        { status: 400 }
      );
    }

    const isAttending = attending === "Yes, we'll be there!";
    const adults = isAttending ? Math.max(0, Number(body.adults) || 0) : 0;
    const children = isAttending ? Math.max(0, Number(body.children) || 0) : 0;
    const note = String(body.note ?? "").trim();

    if (isAttending && adults + children < 1) {
      return NextResponse.json(
        { ok: false, error: "Please include at least 1 adult or child." },
        { status: 400 }
      );
    }

    const record: RsvpRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: formatPhoenixTimestamp(new Date()),
      guestName,
      attending,
      adults,
      children,
      note,
    };

    await appendRsvp(record);

    return NextResponse.json({
      ok: true,
      message: "Thank you! Your RSVP has been received. We can't wait to celebrate with you!",
    });
  } catch (error) {
    console.error("RSVP submission error:", error);
    return NextResponse.json(
      { ok: false, error: "Unexpected error submitting RSVP. Please try again." },
      { status: 500 }
    );
  }
}
