import { NextResponse } from "next/server";
import { isAuthorizedHostRequest } from "@/lib/auth";
import {
  appendRsvp,
  deleteRsvpById,
  isBlobConfigured,
  readAllRsvps,
  updateRsvpById,
} from "@/lib/rsvpStore";
import type { RsvpPayload, RsvpRecord } from "@/types/rsvp";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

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

export async function GET(request: Request) {
  if (!isAuthorizedHostRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Invalid or missing access code." },
      { status: 401, headers: NO_CACHE_HEADERS }
    );
  }

  try {
    const records = await readAllRsvps();
    return NextResponse.json(
      {
        ok: true,
        persistent: isBlobConfigured(),
        count: records.length,
        rsvps: records,
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error("Failed to fetch RSVPs:", error);
    return NextResponse.json(
      {
        ok: false,
        persistent: isBlobConfigured(),
        error: error instanceof Error ? error.message : "Failed to load RSVPs.",
        rsvps: [],
      },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<RsvpPayload>;
    const guestName = String(body.guestName ?? "").trim();
    const attending = body.attending;

    if (!guestName) {
      return NextResponse.json(
        { ok: false, error: "Guest name is required." },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    if (attending !== "Yes, we'll be there!" && attending !== "Sorry, can't make it") {
      return NextResponse.json(
        { ok: false, error: "Please select whether you will be attending." },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const isAttending = attending === "Yes, we'll be there!";
    const adults = isAttending ? Math.max(0, Number(body.adults) || 0) : 0;
    const children = isAttending ? Math.max(0, Number(body.children) || 0) : 0;
    const note = String(body.note ?? "").trim();

    if (isAttending && adults + children < 1) {
      return NextResponse.json(
        { ok: false, error: "Please include at least 1 adult or child." },
        { status: 400, headers: NO_CACHE_HEADERS }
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

    return NextResponse.json(
      {
        ok: true,
        persistent: isBlobConfigured(),
        message: "Thank you! Your RSVP has been received. We can't wait to celebrate with you!",
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error("RSVP submission error:", error);
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? `Failed to save RSVP: ${error.message}`
            : "Unexpected error submitting RSVP. Please try again.",
      },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function PATCH(request: Request) {
  if (!isAuthorizedHostRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Invalid or missing access code." },
      { status: 401, headers: NO_CACHE_HEADERS }
    );
  }

  try {
    const body = (await request.json()) as Partial<RsvpRecord>;
    const id = String(body.id ?? "").trim();

    if (!id) {
      return NextResponse.json(
        { ok: false, error: "Record ID is required." },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const guestName = String(body.guestName ?? "").trim();
    if (!guestName) {
      return NextResponse.json(
        { ok: false, error: "Guest name cannot be empty." },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const attending = body.attending;
    if (attending !== "Yes, we'll be there!" && attending !== "Sorry, can't make it") {
      return NextResponse.json(
        { ok: false, error: "Invalid RSVP status." },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const isAttending = attending === "Yes, we'll be there!";
    const adults = isAttending ? Math.max(0, Number(body.adults) || 0) : 0;
    const children = isAttending ? Math.max(0, Number(body.children) || 0) : 0;

    if (isAttending && adults + children < 1) {
      return NextResponse.json(
        { ok: false, error: "Attending guests must have at least 1 adult or child." },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const updated = await updateRsvpById(id, {
      guestName,
      attending,
      adults,
      children,
      note: String(body.note ?? ""),
    });

    if (!updated) {
      return NextResponse.json(
        { ok: false, error: "RSVP entry not found." },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(
      { ok: true, rsvp: updated },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error("Failed to update RSVP:", error);
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Failed to update RSVP.",
      },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function DELETE(request: Request) {
  if (!isAuthorizedHostRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Invalid or missing access code." },
      { status: 401, headers: NO_CACHE_HEADERS }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = String(searchParams.get("id") ?? "").trim();

    if (!id) {
      return NextResponse.json(
        { ok: false, error: "Record ID is required." },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const deleted = await deleteRsvpById(id);
    if (!deleted) {
      return NextResponse.json(
        { ok: false, error: "RSVP entry not found." },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(
      { ok: true },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error("Failed to delete RSVP:", error);
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Failed to delete RSVP.",
      },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
