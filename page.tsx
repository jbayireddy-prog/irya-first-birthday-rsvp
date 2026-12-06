"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { RsvpRecord } from "@/types/rsvp";

interface GuestListApiResponse {
  ok: boolean;
  persistent?: boolean;
  rsvps?: RsvpRecord[];
  error?: string;
}

export default function GuestListPage() {
  const [records, setRecords] = useState<RsvpRecord[]>([]);
  const [persistent, setPersistent] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadRsvps = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/rsvp?t=${Date.now()}`, {
        cache: "no-store",
      });
      const data: GuestListApiResponse = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Could not load RSVPs.");
      }
      setRecords(Array.isArray(data.rsvps) ? data.rsvps : []);
      setPersistent(Boolean(data.persistent));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load guest list.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRsvps();
  }, [loadRsvps]);

  const attendingRecords = records.filter(
    (r) => r.attending === "Yes, we'll be there!"
  );
  const totalAdults = attendingRecords.reduce((sum, r) => sum + (r.adults || 0), 0);
  const totalChildren = attendingRecords.reduce((sum, r) => sum + (r.children || 0), 0);
  const totalGuests = totalAdults + totalChildren;

  return (
    <main className="page-wrapper wide-wrapper">
      <section className="rsvp-card">
        <div className="rsvp-header">
          <span className="rsvp-badge">Host Guest List</span>
          <h1 className="rsvp-heading">Irya&apos;s Birthday RSVPs</h1>
          <p className="rsvp-subtitle">
            Live guest responses with downloadable spreadsheet file
          </p>
        </div>

        {!loading && !persistent && (
          <div className="notice-banner">
            <strong>Storage not yet active on this deployment:</strong> In Vercel, go to{" "}
            <strong>Storage → Create → Blob</strong>, connect it to this project, and{" "}
            <strong>Redeploy</strong> so RSVPs persist permanently.
          </div>
        )}

        {error && (
          <div className="error-banner" role="alert" style={{ marginBottom: "16px" }}>
            {error}
          </div>
        )}

        <div className="stats-row">
          <div className="stat-card">
            <span className="stat-number">{records.length}</span>
            <span className="stat-label">Responses</span>
          </div>
          <div className="stat-card">
            <span className="stat-number">{totalAdults}</span>
            <span className="stat-label">Adults</span>
          </div>
          <div className="stat-card">
            <span className="stat-number">{totalChildren}</span>
            <span className="stat-label">Children</span>
          </div>
          <div className="stat-card">
            <span className="stat-number">{totalGuests}</span>
            <span className="stat-label">Total Attending</span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "18px",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
            <a href="/api/rsvp/file" className="primary-pill-link">
              Download CSV File
            </a>
            <button
              type="button"
              onClick={loadRsvps}
              className="secondary-button"
              disabled={loading}
            >
              {loading ? "Refreshing..." : "Refresh List"}
            </button>
          </div>
          <Link href="/" className="secondary-button">
            &larr; Back to Invitation
          </Link>
        </div>

        {loading && records.length === 0 ? (
          <p style={{ textAlign: "center", color: "var(--text-muted)", padding: "24px 0" }}>
            Loading RSVPs...
          </p>
        ) : records.length === 0 ? (
          <p style={{ textAlign: "center", color: "var(--text-muted)", padding: "24px 0" }}>
            No RSVPs recorded yet. Share your invitation link to start collecting responses!
          </p>
        ) : (
          <div className="table-scroll">
            <table className="rsvp-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Guest Name</th>
                  <th>RSVP Status</th>
                  <th>Adults</th>
                  <th>Children</th>
                  <th>Additional Note</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => {
                  const yes = r.attending === "Yes, we'll be there!";
                  return (
                    <tr key={r.id}>
                      <td style={{ whiteSpace: "nowrap", fontSize: "0.84rem" }}>
                        {r.timestamp}
                      </td>
                      <td style={{ fontWeight: 600 }}>{r.guestName}</td>
                      <td>
                        <span className={yes ? "status-pill-yes" : "status-pill-no"}>
                          {r.attending}
                        </span>
                      </td>
                      <td>{r.adults}</td>
                      <td>{r.children}</td>
                      <td>{r.note || "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
