import { del, list, put } from "@vercel/blob";
import { promises as fs } from "fs";
import path from "path";
import type { RsvpRecord } from "@/types/rsvp";

const BLOB_PREFIX = "rsvps/";
const TMP_FILE_PATH = path.join("/tmp", "irya-birthday-rsvps.json");

export function getBlobToken(): string | undefined {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    return process.env.BLOB_READ_WRITE_TOKEN;
  }
  for (const [key, value] of Object.entries(process.env)) {
    if (key.endsWith("_READ_WRITE_TOKEN") && value && value.startsWith("vercel_blob_")) {
      return value;
    }
  }
  return undefined;
}

export function isBlobConfigured(): boolean {
  return Boolean(getBlobToken() || process.env.BLOB_STORE_ID || process.env.VERCEL_OIDC_TOKEN);
}

export async function readAllRsvps(): Promise<RsvpRecord[]> {
  const token = getBlobToken();

  if (isBlobConfigured()) {
    const { blobs } = await list({
      prefix: BLOB_PREFIX,
      limit: 1000,
      ...(token ? { token } : {}),
    });
    const jsonBlobs = blobs.filter((b) => b.pathname.endsWith(".json"));

    if (jsonBlobs.length === 0) {
      return [];
    }

    const records = await Promise.all(
      jsonBlobs.map(async (blob) => {
        try {
          const urlWithBust = `${blob.url}?t=${Date.now()}`;
          const res = await fetch(urlWithBust, { cache: "no-store" });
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
  const token = getBlobToken();

  if (isBlobConfigured()) {
    const pathname = `${BLOB_PREFIX}${record.id}.json`;
    await put(pathname, JSON.stringify(record, null, 2), {
      access: "public",
      addRandomSuffix: true,
      contentType: "application/json",
      ...(token ? { token } : {}),
    });
    return;
  }

  const existing = await readAllRsvps();
  const updated = [...existing, record];
  await fs.writeFile(TMP_FILE_PATH, JSON.stringify(updated, null, 2), "utf-8");
}

export async function deleteRsvpById(id: string): Promise<boolean> {
  const token = getBlobToken();

  if (isBlobConfigured()) {
    const { blobs } = await list({
      prefix: `${BLOB_PREFIX}${id}`,
      limit: 50,
      ...(token ? { token } : {}),
    });

    if (blobs.length === 0) {
      return false;
    }

    await del(
      blobs.map((b) => b.url),
      ...(token ? [{ token }] : [])
    );
    return true;
  }

  const existing = await readAllRsvps();
  const filtered = existing.filter((r) => r.id !== id);
  if (filtered.length === existing.length) {
    return false;
  }
  await fs.writeFile(TMP_FILE_PATH, JSON.stringify(filtered, null, 2), "utf-8");
  return true;
}

export async function updateRsvpById(
  id: string,
  updates: Partial<Pick<RsvpRecord, "guestName" | "attending" | "adults" | "children" | "note">>
): Promise<RsvpRecord | null> {
  const existing = await readAllRsvps();
  const target = existing.find((r) => r.id === id);
  if (!target) {
    return null;
  }

  const attending = updates.attending ?? target.attending;
  const isAttending = attending === "Yes, we'll be there!";

  const updatedRecord: RsvpRecord = {
    ...target,
    guestName: updates.guestName !== undefined ? updates.guestName.trim() : target.guestName,
    attending,
    adults: isAttending
      ? Math.max(0, updates.adults !== undefined ? Number(updates.adults) || 0 : target.adults)
      : 0,
    children: isAttending
      ? Math.max(0, updates.children !== undefined ? Number(updates.children) || 0 : target.children)
      : 0,
    note: updates.note !== undefined ? updates.note.trim() : target.note,
  };

  const token = getBlobToken();

  if (isBlobConfigured()) {
    const { blobs } = await list({
      prefix: `${BLOB_PREFIX}${id}`,
      limit: 50,
      ...(token ? { token } : {}),
    });

    if (blobs.length > 0) {
      await del(
        blobs.map((b) => b.url),
        ...(token ? [{ token }] : [])
      );
    }

    const pathname = `${BLOB_PREFIX}${updatedRecord.id}.json`;
    await put(pathname, JSON.stringify(updatedRecord, null, 2), {
      access: "public",
      addRandomSuffix: true,
      contentType: "application/json",
      ...(token ? { token } : {}),
    });

    return updatedRecord;
  }

  const nextList = existing.map((r) => (r.id === id ? updatedRecord : r));
  await fs.writeFile(TMP_FILE_PATH, JSON.stringify(nextList, null, 2), "utf-8");
  return updatedRecord;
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
