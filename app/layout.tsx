import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../assets/styles.css";

export const metadata: Metadata = {
  title: "Multi-step form | Frontend Mentor",
  description: "Choose a gaming plan and customize your subscription.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
