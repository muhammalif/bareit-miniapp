import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Slackey } from "next/font/google";
import { SafeArea } from "@/app/components/SafeArea";
import { appConfig } from "@/app.config";
import { Providers } from "@/app/providers";
import { Toaster } from "react-hot-toast";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: appConfig.name,
    description: appConfig.description,
    icons: {
      icon: "/bareit-icon.png",
    },
    openGraph: {
      title: appConfig.ogTitle,
      description: appConfig.ogDescription,
      images: [appConfig.ogImageUrl],
      url: appConfig.homeUrl,
      type: "website",
    },
    other: {
      "base:app_id": "69c3bf126d153fb47b06addd",
    },
  };
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const slackey = Slackey({
  variable: "--font-slackey",
  weight: "400",
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${plusJakartaSans.variable} ${slackey.variable}`}>
        <Providers>
          <SafeArea>{children}</SafeArea>
          <Toaster
            position="top-center"
            toastOptions={{
              style: {
                background: '#333',
                color: '#fff',
                borderRadius: '12px',
              },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
