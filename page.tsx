"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { AttendanceChoice, RsvpRecord } from "@/types/rsvp";

interface GuestListApiResponse {
  ok: boolean;
  persistent?: boolean;
  rsvps?: RsvpRecord[];
  error?: string;
}

const YES_OPTION: AttendanceChoice = "Yes, we'll be there!";
const NO_OPTION: AttendanceChoice = "Sorry, can't make it";

export default function GuestListPage() {
  const [records, setRecords] = useState<RsvpRecord[]>([]);
  const [persistent, setPersistent] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState<string>("");
  const [editAttending, setEditAttending] = useState<AttendanceChoice>(YES_OPTION);
  const [editAdults, setEditAdults] = useState<number>(1);
  const [editChildren, setEditChildren] = useState<number>(0);
  const [editNote, setEditNote] = useState<string>("");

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

  const startEditing = (record: RsvpRecord) => {
    setError(null);
    setEditingId(record.id);
    setEditName(record.guestName);
    setEditAttending(record.attending);
    setEditAdults(record.adults);
    setEditChildren(record.children);
    setEditNote(record.note || "");
  };

  const cancelEditing = () => {
    setEditingId(null);
  };

  const handleSaveEdit = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      const isAttending = editAttending === YES_OPTION;
      const res = await fetch("/api/rsvp", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          guestName: editName,
          attending: editAttending,
          adults: isAttending ? editAdults : 0,
          children: isAttending ? editChildren : 0,
          note: editNote,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to save changes.");
      }
      setEditingId(null);
      await loadRsvps();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update entry.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (record: RsvpRecord) => {
    const confirmed = window.confirm(
      `Remove RSVP entry for "${record.guestName}"?`
    );
    if (!confirmed) return;

    setBusyId(record.id);
    setError(null);
    try {
      const res = await fetch(`/api/rsvp?id=${encodeURIComponent(record.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to delete entry.");
      }
      if (editingId === record.id) {
        setEditingId(null);
      }
      setRecords((prev) => prev.filter((r) => r.id !== record.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete entry.");
    } finally {
      setBusyId(null);
    }
  };

  const attendingRecords = records.filter((r) => r.attending === YES_OPTION);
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
            Manage guest responses, edit headcounts, or download the CSV file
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
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => {
                  const isEditing = editingId === r.id;
                  const isBusy = busyId === r.id;
                  const yes = r.attending === YES_OPTION;

                  if (isEditing) {
                    const editYes = editAttending === YES_OPTION;
                    return (
                      <tr key={r.id} style={{ background: "var(--ivory)" }}>
                        <td style={{ whiteSpace: "nowrap", fontSize: "0.82rem" }}>
                          {r.timestamp}
                        </td>
                        <td>
                          <input
                            type="text"
                            className="text-input"
                            style={{ padding: "7px 10px", fontSize: "0.9rem", minWidth: "140px" }}
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            disabled={isBusy}
                          />
                        </td>
                        <td>
                          <select
                            className="text-input"
                            style={{ padding: "7px 10px", fontSize: "0.88rem", minWidth: "155px" }}
                            value={editAttending}
                            onChange={(e) =>
                              setEditAttending(e.target.value as AttendanceChoice)
                            }
                            disabled={isBusy}
                          >
                            <option value={YES_OPTION}>{YES_OPTION}</option>
                            <option value={NO_OPTION}>{NO_OPTION}</option>
                          </select>
                        </td>
                        <td>
                          <input
                            type="number"
                            min={0}
                            max={20}
                            className="text-input"
                            style={{ padding: "7px 8px", fontSize: "0.9rem", width: "68px" }}
                            value={editYes ? editAdults : 0}
                            onChange={(e) => setEditAdults(Number(e.target.value) || 0)}
                            disabled={isBusy || !editYes}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min={0}
                            max={20}
                            className="text-input"
                            style={{ padding: "7px 8px", fontSize: "0.9rem", width: "68px" }}
                            value={editYes ? editChildren : 0}
                            onChange={(e) => setEditChildren(Number(e.target.value) || 0)}
                            disabled={isBusy || !editYes}
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            className="text-input"
                            style={{ padding: "7px 10px", fontSize: "0.9rem", minWidth: "140px" }}
                            value={editNote}
                            onChange={(e) => setEditNote(e.target.value)}
                            disabled={isBusy}
                          />
                        </td>
                        <td style={{ whiteSpace: "nowrap" }}>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(r.id)}
                              disabled={isBusy}
                              style={{
                                padding: "6px 12px",
                                borderRadius: "999px",
                                border: "none",
                                background: "var(--sea-green)",
                                color: "#ffffff",
                                fontSize: "0.82rem",
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              {isBusy ? "Saving..." : "Save"}
                            </button>
                            <button
                              type="button"
                              onClick={cancelEditing}
                              disabled={isBusy}
                              style={{
                                padding: "6px 10px",
                                borderRadius: "999px",
                                border: "1px solid rgba(47, 107, 88, 0.35)",
                                background: "#ffffff",
                                color: "var(--text-muted)",
                                fontSize: "0.82rem",
                                cursor: "pointer",
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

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
                      <td style={{ whiteSpace: "nowrap" }}>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            type="button"
                            onClick={() => startEditing(r)}
                            disabled={isBusy}
                            style={{
                              padding: "5px 11px",
                              borderRadius: "999px",
                              border: "1px solid var(--sea-green)",
                              background: "var(--ivory-card)",
                              color: "var(--sea-green)",
                              fontSize: "0.82rem",
                              fontWeight: 500,
                              cursor: "pointer",
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(r)}
                            disabled={isBusy}
                            style={{
                              padding: "5px 11px",
                              borderRadius: "999px",
                              border: "1px solid rgba(155, 59, 59, 0.4)",
                              background: "var(--error-bg)",
                              color: "var(--error-text)",
                              fontSize: "0.82rem",
                              fontWeight: 500,
                              cursor: "pointer",
                            }}
                          >
                            {isBusy ? "..." : "Delete"}
                          </button>
                        </div>
                      </td>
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
