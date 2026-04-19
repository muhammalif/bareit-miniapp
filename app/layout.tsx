import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Slackey } from "next/font/google";
import { SafeArea } from "@/app/components/SafeArea";
import { farcasterConfig } from "@/farcaster.config";
import { Providers } from "@/app/providers";
import { Toaster } from "react-hot-toast";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: farcasterConfig.miniapp.name,
    description: farcasterConfig.miniapp.description,
    // /harden L-5: Explicit viewport prevents double-tap zoom in Farcaster WebView
    other: {
      "fc:frame": JSON.stringify({
        version: farcasterConfig.miniapp.version,
        imageUrl: farcasterConfig.miniapp.heroImageUrl,
        button: {
          title: `Join ${farcasterConfig.miniapp.name} to play Truth or Dare onchain`,
          action: {
            name: `Launch ${farcasterConfig.miniapp.name}`,
            type: "launch_frame",
          },
        },
      }),
      "base:app_id": "69c3bf126d153fb47b06addd",
    },
  };
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

// /normalize M-1: Plus Jakarta Sans — more distinctive than Inter, less AI-template feel
// /optimize L-1: Removed Source_Code_Pro (unused, ~80KB saved)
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
    <Providers>
      <html lang="en">
        <body className={`${plusJakartaSans.variable} ${slackey.variable}`}>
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
        </body>
      </html>
    </Providers>
  );
}
