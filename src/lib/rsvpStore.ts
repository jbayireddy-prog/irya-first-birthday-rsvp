import { list, put } from "@vercel/blob";
import { promises as fs } from "fs";
import path from "path";
import type { RsvpRecord } from "@/types/rsvp";

const BLOB_PATHNAME = "irya-birthday-rsvps.json";
const TMP_FILE_PATH = path.join("/tmp", "irya-birthday-rsvps.json");

export function isBlobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export async function readAllRsvps(): Promise<RsvpRecord[]> {
  if (isBlobConfigured()) {
    try {
      const { blobs } = await list({ prefix: BLOB_PATHNAME, limit: 5 });
      const exactBlob = blobs.find((b) => b.pathname === BLOB_PATHNAME) ?? blobs[0];
      if (!exactBlob) {
        return [];
      }
      const res = await fetch(exactBlob.url, { cache: "no-store" });
      if (!res.ok) {
        return [];
      }
      const data = await res.json();
      return Array.isArray(data) ? (data as RsvpRecord[]) : [];
    } catch (error) {
      console.error("Failed reading RSVPs from Vercel Blob:", error);
      return [];
    }
  }

  // Local / fallback storage when Blob store is not yet connected
  try {
    const raw = await fs.readFile(TMP_FILE_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RsvpRecord[]) : [];
  } catch {
    return [];
  }
}

export async function appendRsvp(record: RsvpRecord): Promise<RsvpRecord[]> {
  const existing = await readAllRsvps();
  const updated = [...existing, record];

  if (isBlobConfigured()) {
    await put(BLOB_PATHNAME, JSON.stringify(updated, null, 2), {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    });
    return updated;
  }

  await fs.writeFile(TMP_FILE_PATH, JSON.stringify(updated, null, 2), "utf-8");
  return updated;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  if (str.includes('"') || str.includes(",") || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildRsvpCsv(records: RsvpRecord[]): string {
  const headers = [
    "Timestamp",
    "Guest Name",
    "RSVP Status",
    "Number of Adults",
    "Number of Children",
    "Additional Note",
  ];

  const rows = records.map((r) =>
    [
      r.timestamp,
      r.guestName,
      r.attending,
      r.adults,
      r.children,
      r.note,
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  return [headers.join(","), ...rows].join("\r\n");
}
