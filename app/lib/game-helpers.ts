import { DEEP_LINK_BASE, BASESCAN_TX_URL } from "@/app/lib/constants";
import type { ChallengeSession } from "@/app/lib/types";
import type { Challenge } from "@/app/lib/queries";

// ─── Username ────────────────────────────────────────────────────────────

export function deriveUsername(address: string | undefined): string {
  if (!address) return "degen";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

// ─── Share Text Generators ───────────────────────────────────────────────

export function generateTruthSoloShareText(
  content: string,
  answer: string,
  txHash: string | null
): string {
  const base = `Spilling the TRUTH on BareIt\n\nQ: ${content}\nA: ${answer}`;
  if (txHash) {
    return `${base}\n\nProof: ${BASESCAN_TX_URL}${txHash}\n\nDare to play? ${DEEP_LINK_BASE}`;
  }
  return `${base}\n\nDare to play? ${DEEP_LINK_BASE}`;
}

export function generateTruthShowdownShareText(
  content: string,
  challenger: string,
  challengerAnswer: string,
  target: string,
  targetAnswer: string,
  txHash: string | null
): string {
  const base = `Truth Showdown!\n\nQ: ${content}\n${challenger}: ${challengerAnswer}\n${target}: ${targetAnswer}`;
  if (txHash) {
    return `${base}\n\nProof: ${BASESCAN_TX_URL}${txHash}\n\nPlayed on ${DEEP_LINK_BASE}`;
  }
  return `${base}\n\nPlayed on ${DEEP_LINK_BASE}`;
}

export function generateDareShareText(
  content: string,
  txHash: string | null
): string {
  const base = `Doing a DARE on BareIt\n\n"${content}"\n\n#BaseWarrior`;
  if (txHash) {
    return `${base}\n\nProof: ${BASESCAN_TX_URL}${txHash}`;
  }
  return base;
}

export function generateDareVerifyShareText(
  content: string,
  txHash: string | null
): string {
  const base = `Just cleared an insane DARE on BareIt: "${content}"\n\nVerified on Base`;
  if (txHash) {
    return `${base}\n\nProof: ${BASESCAN_TX_URL}${txHash}`;
  }
  return base;
}

export function generateCowardShareText(
  txHash: string | null
): string {
  const base = `I just minted the "BareIt Coward" NFT on Base. I couldn't handle the truth.`;
  if (txHash) {
    return `${base}\n\nProof: ${BASESCAN_TX_URL}${txHash}\n\nDare to play? ${DEEP_LINK_BASE}`;
  }
  return `${base}\n\nDare to play? ${DEEP_LINK_BASE}`;
}

export function generateChallengeInviteText(session: ChallengeSession): string {
  return `I answered this truth. Can you handle the same one?\n\n${DEEP_LINK_BASE}?challenge=${session.id}`;
}

export function generateChainPassText(session: ChallengeSession): string {
  return `You're next in my dare chain. Keep it going!\n\n${DEEP_LINK_BASE}?challenge=${session.id}`;
}

export function generateCompletedShareText(content: string, txHash: string | null): string {
  const base = `Just cleared an insane challenge on BareIt: "${content}"\n\nVerified on Base`;
  if (txHash) {
    return `${base}\n\nProof: ${BASESCAN_TX_URL}${txHash}`;
  }
  return base;
}

// ─── Session Status Checks ───────────────────────────────────────────────

export function isTruthShowdown(session: ChallengeSession): boolean {
  return session.session_type === "truth_showdown";
}

export function isDareChain(session: ChallengeSession): boolean {
  return session.session_type === "dare_chain";
}

export function isSessionExpired(session: ChallengeSession): boolean {
  return session.status === "EXPIRED";
}

export function isSessionCompleted(session: ChallengeSession): boolean {
  return session.status === "COMPLETED";
}
