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
const STORAGE_KEY = "irya_host_passcode";

export default function GuestListPage() {
  const [passcodeInput, setPasscodeInput] = useState<string>("");
  const [unlockedCode, setUnlockedCode] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState<boolean>(false);

  const [records, setRecords] = useState<RsvpRecord[]>([]);
  const [persistent, setPersistent] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState<string>("");
  const [editAttending, setEditAttending] = useState<AttendanceChoice>(YES_OPTION);
  const [editAdults, setEditAdults] = useState<number>(1);
  const [editChildren, setEditChildren] = useState<number>(0);
  const [editNote, setEditNote] = useState<string>("");

  const fetchWithCode = useCallback(async (code: string, isInitialUnlock = false) => {
    if (isInitialUnlock) {
      setUnlocking(true);
      setAuthError(null);
    } else {
      setLoading(true);
      setError(null);
    }

    try {
      const res = await fetch(`/api/rsvp?t=${Date.now()}`, {
        cache: "no-store",
        headers: {
          "x-host-passcode": code,
        },
      });
      const data: GuestListApiResponse = await res.json();

      if (res.status === 401) {
        sessionStorage.removeItem(STORAGE_KEY);
        setUnlockedCode(null);
        setAuthError("Incorrect code. Please try again.");
        return;
      }

      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Could not load RSVPs.");
      }

      sessionStorage.setItem(STORAGE_KEY, code);
      setUnlockedCode(code);
      setRecords(Array.isArray(data.rsvps) ? data.rsvps : []);
      setPersistent(Boolean(data.persistent));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load guest list.";
      if (isInitialUnlock) {
        setAuthError(msg);
      } else {
        setError(msg);
      }
    } finally {
      setUnlocking(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved) {
      fetchWithCode(saved, true);
    }
  }, [fetchWithCode]);

  const handleUnlockSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = passcodeInput.trim();
    if (!trimmed) {
      setAuthError("Please enter the access code.");
      return;
    }
    await fetchWithCode(trimmed, true);
  };

  const handleLock = () => {
    sessionStorage.removeItem(STORAGE_KEY);
    setUnlockedCode(null);
    setPasscodeInput("");
    setRecords([]);
    setEditingId(null);
    setAuthError(null);
  };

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
    if (!unlockedCode) return;
    setBusyId(id);
    setError(null);
    try {
      const isAttending = editAttending === YES_OPTION;
      const res = await fetch("/api/rsvp", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-host-passcode": unlockedCode,
        },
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
      await fetchWithCode(unlockedCode, false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update entry.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (record: RsvpRecord) => {
    if (!unlockedCode) return;
    const confirmed = window.confirm(
      `Remove RSVP entry for "${record.guestName}"?`
    );
    if (!confirmed) return;

    setBusyId(record.id);
    setError(null);
    try {
      const res = await fetch(`/api/rsvp?id=${encodeURIComponent(record.id)}`, {
        method: "DELETE",
        headers: {
          "x-host-passcode": unlockedCode,
        },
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

  if (!unlockedCode) {
    return (
      <main className="page-wrapper">
        <section className="rsvp-card" style={{ maxWidth: "440px", margin: "40px auto", width: "100%" }}>
          <div className="rsvp-header">
            <span className="rsvp-badge">Host Access</span>
            <h1 className="rsvp-heading">Enter Access Code</h1>
            <p className="rsvp-subtitle">
              Please enter the passcode to view Irya&apos;s guest list.
            </p>
          </div>

          <form className="rsvp-form" onSubmit={handleUnlockSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="hostPasscode" className="form-label">
                Access Code
              </label>
              <input
                id="hostPasscode"
                type="password"
                autoComplete="off"
                placeholder="Enter code"
                className="text-input"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                disabled={unlocking}
              />
            </div>

            {authError && (
              <div className="error-banner" role="alert">
                {authError}
              </div>
            )}

            <button type="submit" className="submit-button" disabled={unlocking}>
              {unlocking ? "Checking..." : "View Guest List"}
            </button>

            <div style={{ textAlign: "center", marginTop: "6px" }}>
              <Link href="/" className="map-link">
                &larr; Back to Invitation
              </Link>
            </div>
          </form>
        </section>
      </main>
    );
  }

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
            <a
              href={`/api/rsvp/file?code=${encodeURIComponent(unlockedCode)}`}
              className="primary-pill-link"
            >
              Download CSV File
            </a>
            <button
              type="button"
              onClick={() => fetchWithCode(unlockedCode, false)}
              className="secondary-button"
              disabled={loading}
            >
              {loading ? "Refreshing..." : "Refresh List"}
            </button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
            <button type="button" onClick={handleLock} className="secondary-button">
              Lock
            </button>
            <Link href="/" className="secondary-button">
              &larr; Invitation
            </Link>
          </div>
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
