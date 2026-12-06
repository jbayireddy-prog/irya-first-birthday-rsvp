"use client";

import React, { useState } from "react";
import { EVENT_DETAILS } from "@/config/rsvpConfig";

export default function InvitationHeader() {
  const [imgSrc, setImgSrc] = useState(EVENT_DETAILS.invitationImagePath);

  return (
    <header className="invitation-section">
      <div className="invitation-frame">
        <div className="invitation-inner-border">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imgSrc}
            alt={`${EVENT_DETAILS.title} — ${EVENT_DETAILS.honoree}'s First Birthday Invitation`}
            className="invitation-image"
            onError={() => {
              if (imgSrc !== EVENT_DETAILS.fallbackInvitationPath) {
                setImgSrc(EVENT_DETAILS.fallbackInvitationPath);
              }
            }}
          />
        </div>
      </div>

      <section className="details-card" aria-label="Event Details" style={{ marginTop: "18px" }}>
        <p className="details-eyebrow">Celebrating {EVENT_DETAILS.honoree}&apos;s First Year</p>
        <h1 className="details-title">{EVENT_DETAILS.title}</h1>
        <div className="details-grid">
          <div className="detail-item">
            <span className="detail-label">Date</span>
            <span className="detail-value">{EVENT_DETAILS.date}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Time</span>
            <span className="detail-value">{EVENT_DETAILS.time}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Location</span>
            <span className="detail-value">{EVENT_DETAILS.locationName}</span>
            <span className="detail-subvalue">{EVENT_DETAILS.address}</span>
            <a
              href={EVENT_DETAILS.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="map-link"
            >
              Open in Maps
            </a>
          </div>
        </div>
      </section>
    </header>
  );
}
