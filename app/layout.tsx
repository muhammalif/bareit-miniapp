import type { Metadata } from "next";
import { Inter, Source_Code_Pro, Slackey } from "next/font/google";
import { SafeArea } from "@/app/components/SafeArea";
import { farcasterConfig } from "@/farcaster.config";
import { Providers } from "@/app/providers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: farcasterConfig.miniapp.name,
    description: farcasterConfig.miniapp.description,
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
    },
  };
}

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const sourceCodePro = Source_Code_Pro({
  variable: "--font-source-code-pro",
  subsets: ["latin"],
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
        <body className={`${inter.variable} ${sourceCodePro.variable} ${slackey.variable}`}>
          <SafeArea>{children}</SafeArea>
        </body>
      </html>
    </Providers>
  );
}
