import React from "react";
import InvitationHeader from "@/components/InvitationHeader";
import RsvpForm from "@/components/RsvpForm";

export default function HomePage() {
  return (
    <main className="page-wrapper">
      <InvitationHeader />
      <RsvpForm />
      <footer className="footer-note">
        With love, celebrating Irya&apos;s First Birthday &bull; December 13th, 2026
      </footer>
    </main>
  );
}
