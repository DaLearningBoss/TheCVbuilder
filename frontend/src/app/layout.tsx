import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TheCVbuilder - Create ATS-Optimized CVs",
  description:
    "Build professional, ATS-optimized CVs that get past automated screening systems. AI-powered bullet improvement, job description tailoring, and PDF/DOCX export.",
  keywords: [
    "CV builder",
    "resume builder",
    "ATS optimization",
    "job application",
    "professional CV",
    "resume templates",
  ],
  authors: [{ name: "TheCVbuilder" }],
  openGraph: {
    title: "TheCVbuilder - Build CVs that get past ATS systems",
    description:
      "Create professional, ATS-optimized CVs in minutes. Smart templates designed to pass automated screening while looking great to recruiters.",
    url: "https://thecvbuilder.com",
    siteName: "TheCVbuilder",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "TheCVbuilder - Build CVs that get past ATS systems",
    description:
      "Create professional, ATS-optimized CVs in minutes. Smart templates designed to pass automated screening while looking great to recruiters.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
