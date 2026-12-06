"use client";

import React, { useState } from "react";
import ConfettiBurst from "@/components/ConfettiBurst";
import type { AttendanceChoice, RsvpApiResponse } from "@/types/rsvp";

const YES_OPTION: AttendanceChoice = "Yes, we'll be there!";
const NO_OPTION: AttendanceChoice = "Sorry, can't make it";

export default function RsvpForm() {
  const [guestName, setGuestName] = useState("");
  const [attending, setAttending] = useState<AttendanceChoice | "">("");
  const [adults, setAdults] = useState<number>(1);
  const [children, setChildren] = useState<number>(0);
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  const isAttending = attending === YES_OPTION;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = guestName.trim();
    if (!trimmedName) {
      setErrorMessage("Please enter your name.");
      return;
    }

    if (!attending) {
      setErrorMessage("Please let us know if you will be attending.");
      return;
    }

    if (isAttending && adults < 1 && children < 1) {
      setErrorMessage("Please select at least 1 guest attending.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/rsvp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          guestName: trimmedName,
          attending,
          adults: isAttending ? adults : 0,
          children: isAttending ? children : 0,
          note: note.trim(),
        }),
      });

      const data: RsvpApiResponse = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Unable to submit your RSVP right now.");
      }

      setSubmitted(true);
      setShowConfetti(isAttending);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Something went wrong while sending your RSVP. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setGuestName("");
    setAttending("");
    setAdults(1);
    setChildren(0);
    setNote("");
    setErrorMessage(null);
    setSubmitted(false);
    setShowConfetti(false);
  };

  if (submitted) {
    return (
      <>
        <ConfettiBurst active={showConfetti && isAttending} />
        <section className="rsvp-card" aria-live="polite">
          <div className="confirmation-box">
            <div className="confirmation-flourish" aria-hidden="true">
              ✦
            </div>
            <p className="confirmation-message">
              {isAttending
                ? "Thank you! Your RSVP has been received. We can't wait to celebrate with you!"
                : "Thank you for letting us know! We'll miss you and hope to celebrate together soon."}
            </p>
            <p className="confirmation-summary">
              Recorded for <strong>{guestName.trim()}</strong> ({attending}
              {isAttending
                ? ` • ${adults} ${adults === 1 ? "Adult" : "Adults"}, ${children} ${
                    children === 1 ? "Child" : "Children"
                  }`
                : ""}
              )
            </p>
            <button type="button" className="secondary-button" onClick={handleReset}>
              Submit another response
            </button>
          </div>
        </section>
      </>
    );
  }

  return (
    <section className="rsvp-card" aria-labelledby="rsvp-heading">
      <div className="rsvp-header">
        <span className="rsvp-badge">Kindly Respond</span>
        <h2 id="rsvp-heading" className="rsvp-heading">
          RSVP for Irya's Birthday
        </h2>
        <p className="rsvp-subtitle">
          Please let us know if you can join us for our little ballerina's celebration.
        </p>
      </div>

      <form className="rsvp-form" onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="guestName" className="form-label">
            Guest Name<span className="required-mark">*</span>
          </label>
          <input
            id="guestName"
            name="guestName"
            type="text"
            required
            autoComplete="name"
            placeholder="Enter your full name or family name"
            className="text-input"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            disabled={isSubmitting}
          />
        </div>

        <div className="form-group">
          <span id="attending-label" className="form-label">
            Will you be attending?<span className="required-mark">*</span>
          </span>
          <div
            className="attendance-options"
            role="radiogroup"
            aria-labelledby="attending-label"
          >
            <button
              type="button"
              role="radio"
              aria-checked={attending === YES_OPTION}
              className={`choice-button ${attending === YES_OPTION ? "active-yes" : ""}`}
              onClick={() => setAttending(YES_OPTION)}
              disabled={isSubmitting}
            >
              Yes, we'll be there!
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={attending === NO_OPTION}
              className={`choice-button ${attending === NO_OPTION ? "active-no" : ""}`}
              onClick={() => setAttending(NO_OPTION)}
              disabled={isSubmitting}
            >
              Sorry, can't make it
            </button>
          </div>
        </div>

        {isAttending && (
          <div className="guest-counts-panel">
            <div className="form-group">
              <label className="form-label" id="adults-label">
                Number of Adults
              </label>
              <div className="stepper-box" role="group" aria-labelledby="adults-label">
                <button
                  type="button"
                  className="stepper-btn"
                  aria-label="Decrease number of adults"
                  onClick={() => setAdults((prev) => Math.max(0, prev - 1))}
                  disabled={isSubmitting || adults <= 0}
                >
                  −
                </button>
                <span className="stepper-value">{adults}</span>
                <button
                  type="button"
                  className="stepper-btn"
                  aria-label="Increase number of adults"
                  onClick={() => setAdults((prev) => Math.min(15, prev + 1))}
                  disabled={isSubmitting || adults >= 15}
                >
                  +
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" id="children-label">
                Number of Children
              </label>
              <div className="stepper-box" role="group" aria-labelledby="children-label">
                <button
                  type="button"
                  className="stepper-btn"
                  aria-label="Decrease number of children"
                  onClick={() => setChildren((prev) => Math.max(0, prev - 1))}
                  disabled={isSubmitting || children <= 0}
                >
                  −
                </button>
                <span className="stepper-value">{children}</span>
                <button
                  type="button"
                  className="stepper-btn"
                  aria-label="Increase number of children"
                  onClick={() => setChildren((prev) => Math.min(15, prev + 1))}
                  disabled={isSubmitting || children >= 15}
                >
                  +
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="additionalNote" className="form-label">
            Additional Note<span className="optional-mark">(optional)</span>
          </label>
          <textarea
            id="additionalNote"
            name="additionalNote"
            placeholder="Dietary preferences, arrival time, or a sweet birthday wish for Irya..."
            className="textarea-input"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            disabled={isSubmitting}
          />
        </div>

        {errorMessage && (
          <div className="error-banner" role="alert">
            {errorMessage}
          </div>
        )}

        <button type="submit" className="submit-button" disabled={isSubmitting}>
          {isSubmitting ? "Sending RSVP..." : "Send RSVP"}
        </button>
      </form>
    </section>
  );
}
