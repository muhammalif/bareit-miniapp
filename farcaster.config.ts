const ROOT_URL =
  process.env.NEXT_PUBLIC_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');

/**
 * MiniApp configuration object. Must follow the Farcaster MiniApp specification.
 *
 * @see {@link https://miniapps.farcaster.xyz/docs/guides/publishing}
 */
export const farcasterConfig = {
  "accountAssociation": {
    "header": "eyJmaWQiOjEwNjc3NzcsInR5cGUiOiJjdXN0b2R5Iiwia2V5IjoiMHg1Y2Y4M0RDQzRCQzYxMTgyNWUzZDI1MzNBMTE0MDQ0NjczZDcxYjE4In0",
    "payload": "eyJkb21haW4iOiJiYXJlaXQtbWluaWFwcC52ZXJjZWwuYXBwIn0",
    "signature": "ttm1lXQKaeYN5ayvYUvSQfqAx+9vyoaMKWrw5l1YATAOaj/KWaZBQ2/2Qi/gAamJ3vF3xjZhk10VSodkJ7hSvBw="
  },
  miniapp: {
    version: "1",
    name: "BareIt",
    subtitle: "Reveal the Truth. Prove the Dare",
    description: "The ultimate onchain social game. Spill your deepest degen secrets or prove your courage with onchain dares. Your reputation, verified on Base.",
    screenshotUrls: [`${ROOT_URL}/screenshot-portrait.png`],
    iconUrl: `${ROOT_URL}/blue-icon.png`,
    splashImageUrl: `${ROOT_URL}/blue-hero.png`,
    splashBackgroundColor: "#000000",
    homeUrl: ROOT_URL,
    webhookUrl: `${ROOT_URL}/api/webhook`,
    primaryCategory: "social",
    tags: ["social", "games", "onchain-reputation", "base-ecosystem", "fun"],
    heroImageUrl: `${ROOT_URL}/blue-hero.png`,
    tagline: "Dare to be Onchain?",
    ogTitle: "BareIt | Truth or Dare Onchain",
    ogDescription: "Are you brave enough? Join the chaos on BareIt. Complete dares and spill truths to climb the leaderboard.",
    ogImageUrl: `${ROOT_URL}/blue-hero.png`,
  },
} as const;

