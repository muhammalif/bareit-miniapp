/**
 * Phase 0 — Identity strategy for Base Standard migration (see docs/migration-plan.md).
 * Import this in Phase 2–4 code paths instead of re-deciding ad hoc.
 */

export type IdentityMigrationMode = "dual_support_transition";

/** Canonical policy for migrating from Farcaster FID to wallet address. */
export const IDENTITY_MIGRATION_POLICY = {
  mode: "dual_support_transition" satisfies IdentityMigrationMode,

  /**
   * Target primary key after migration: SIWE-verified wallet (EIP-55 checksum at API boundary).
   * Supabase: add `wallet_address`; keep `fid` during transition (Phase 4).
   */
  primaryKey: "wallet_address" as const,

  /** Legacy Farcaster user id — retained for backfill, leaderboards, and optional manual linking. */
  legacyKey: "fid" as const,

  /**
   * Read path until all rows have `wallet_address`: prefer wallet when present, else fall back to `fid`.
   * Write path: dual-write where both are known (transition); new users wallet-only once SIWE ships.
   */
  resolutionOrder: ["wallet_address", "fid"] as const,
} as const;
