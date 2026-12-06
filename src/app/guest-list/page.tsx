import React from "react";
import Link from "next/link";
import { isBlobConfigured, readAllRsvps } from "@/lib/rsvpStore";

export const dynamic = "force-dynamic";

export default async function GuestListPage() {
  const records = await readAllRsvps();
  const persistent = isBlobConfigured();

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

        {!persistent && (
          <div className="notice-banner">
            <strong>One-click permanent storage tip:</strong> In your Vercel project dashboard, open{" "}
            <strong>Storage → Create → Blob</strong> so RSVPs persist permanently across server
            restarts.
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
          <a href="/api/rsvp/file" className="primary-pill-link">
            Download CSV File
          </a>
          <Link href="/" className="secondary-button">
            &larr; Back to Invitation
          </Link>
        </div>

        {records.length === 0 ? (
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
