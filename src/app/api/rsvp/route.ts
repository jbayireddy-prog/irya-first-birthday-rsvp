import { NextResponse } from "next/server";
import { GOOGLE_APPS_SCRIPT_WEB_APP_URL } from "@/config/rsvpConfig";
import type { RsvpPayload } from "@/types/rsvp";

export async function POST(request: Request) {
  try {
    if (
      !GOOGLE_APPS_SCRIPT_WEB_APP_URL ||
      GOOGLE_APPS_SCRIPT_WEB_APP_URL.includes("PASTE_YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE")
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "RSVP destination is not configured yet. Please paste the deployed Google Apps Script Web App URL into src/config/rsvpConfig.ts.",
        },
        { status: 500 }
      );
    }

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

    const scriptResponse = await fetch(GOOGLE_APPS_SCRIPT_WEB_APP_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        guestName,
        attending,
        adults,
        children,
        note,
      }),
      redirect: "follow",
      cache: "no-store",
    });

    const rawText = await scriptResponse.text();
    let parsed: { ok?: boolean; error?: string } = {};
    try {
      parsed = JSON.parse(rawText);
    } catch {
      if (!scriptResponse.ok) {
        return NextResponse.json(
          { ok: false, error: "Failed to save RSVP to Google Sheets." },
          { status: 502 }
        );
      }
    }

    if (parsed.ok === false) {
      return NextResponse.json(
        { ok: false, error: parsed.error || "Google Sheets rejected the submission." },
        { status: 502 }
      );
    }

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
