import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Form / Fitness Coaching",
  description: "Personalized training that fits real life.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
