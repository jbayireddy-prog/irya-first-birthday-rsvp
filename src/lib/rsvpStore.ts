import { list, put } from "@vercel/blob";
import { promises as fs } from "fs";
import path from "path";
import type { RsvpRecord } from "@/types/rsvp";

const BLOB_PREFIX = "rsvps/";
const TMP_FILE_PATH = path.join("/tmp", "irya-birthday-rsvps.json");

export function isBlobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export async function readAllRsvps(): Promise<RsvpRecord[]> {
  if (isBlobConfigured()) {
    try {
      const { blobs } = await list({ prefix: BLOB_PREFIX, limit: 1000 });
      const jsonBlobs = blobs.filter((b) => b.pathname.endsWith(".json"));

      if (jsonBlobs.length === 0) {
        return [];
      }

      const records = await Promise.all(
        jsonBlobs.map(async (blob) => {
          try {
            const res = await fetch(blob.url, { cache: "no-store" });
            if (!res.ok) return null;
            return (await res.json()) as RsvpRecord;
          } catch {
            return null;
          }
        })
      );

      return records
        .filter((r): r is RsvpRecord => Boolean(r && r.guestName))
        .sort((a, b) => a.id.localeCompare(b.id));
    } catch (error) {
      console.error("Failed reading RSVPs from Vercel Blob:", error);
      return [];
    }
  }

  try {
    const raw = await fs.readFile(TMP_FILE_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RsvpRecord[]) : [];
  } catch {
    return [];
  }
}

export async function appendRsvp(record: RsvpRecord): Promise<void> {
  if (isBlobConfigured()) {
    const pathname = `${BLOB_PREFIX}${record.id}.json`;
    await put(pathname, JSON.stringify(record, null, 2), {
      access: "public",
      addRandomSuffix: true,
      contentType: "application/json",
    });
    return;
  }

  const existing = await readAllRsvps();
  const updated = [...existing, record];
  await fs.writeFile(TMP_FILE_PATH, JSON.stringify(updated, null, 2), "utf-8");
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
