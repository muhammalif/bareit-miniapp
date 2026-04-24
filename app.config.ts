const ROOT_URL =
  process.env.NEXT_PUBLIC_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');

export const appConfig = {
  version: "1",
  name: "BareIt",
  subtitle: "Truth or Dare, Verified",
  description: "The ultimate onchain social game. Spill your deepest degen secrets or prove your courage with onchain dares. Your reputation, verified on Base.",
  iconUrl: `${ROOT_URL}/blue-icon.png`,
  splashImageUrl: `${ROOT_URL}/blue-hero.png`,
  splashBackgroundColor: "#000000",
  homeUrl: ROOT_URL,
  primaryCategory: "social",
  tags: ["social", "games", "onchain-reputation", "base-ecosystem", "fun"],
  heroImageUrl: `${ROOT_URL}/blue-hero.png`,
  tagline: "Dare to be Onchain?",
  ogTitle: "BareIt - Truth or Dare",
  ogDescription: "Are you brave enough? Complete dares and spill truths onchain.",
  ogImageUrl: `${ROOT_URL}/blue-hero.png`,
} as const;
