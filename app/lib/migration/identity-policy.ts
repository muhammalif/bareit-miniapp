// Identity migration policy: Farcaster FID → wallet_address (Phase 0)
// Import this in Phase 2–4 code paths instead of re-deciding ad hoc.

export type IdentityMigrationMode = "dual_support_transition";

// Canonical policy: wallet_address is primary, fid is legacy fallback
export const IDENTITY_MIGRATION_POLICY = {
  mode: "dual_support_transition" satisfies IdentityMigrationMode,
  primaryKey: "wallet_address" as const,
  legacyKey: "fid" as const,
  resolutionOrder: ["wallet_address", "fid"] as const,
} as const;
