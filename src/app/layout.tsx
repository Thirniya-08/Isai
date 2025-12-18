import type { Metadata } from "next";
import { Inter, Noto_Sans_Tamil } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const notoSansTamil = Noto_Sans_Tamil({
  subsets: ["tamil"],
  display: "swap",
  variable: "--font-tamil",
});

export const metadata: Metadata = {
  title: "Isai - Tamil Music Streaming",
  description: "Stream and discover Tamil music. Personalized recommendations, curated playlists, and millions of songs.",
  keywords: ["Tamil music", "Tamil songs", "music streaming", "Isai", "A.R. Rahman", "Anirudh"],
  authors: [{ name: "Isai" }],
  openGraph: {
    title: "Isai - Tamil Music Streaming",
    description: "Stream and discover Tamil music with personalized recommendations.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} ${notoSansTamil.variable} antialiased`}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
