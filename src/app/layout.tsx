import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Lora } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Our Little Ballerina Turns ONE — Irya's 1st Birthday RSVP",
  description:
    "Join us on December 13th, 2026 from 01:00 PM onwards at 22463 E Stirrup St, Queen Creek, AZ to celebrate Irya's first birthday.",
  openGraph: {
    title: "Our Little Ballerina Turns ONE — Irya's 1st Birthday",
    description:
      "You're invited to Irya's First Birthday! December 13th, 2026 at 01:00 PM onwards.",
    images: ["/images/irya-invitation.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FAF6EE",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${lora.variable}`}>
      <body>{children}</body>
    </html>
  );
}
