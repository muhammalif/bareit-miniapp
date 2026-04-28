/**
 * BareItChallenge v2 ABI — Wallet-based (no fid param)
 *
 * Phase 2 Migration: Uses msg.sender instead of fid.
 * Contract removes InvalidFid error entirely.
 *
 * Deploy: bash contracts/deploy-v2.sh [testnet|mainnet]
 */
export const BAREIT_CHALLENGE_ABI = [
  {
    inputs: [],
    name: "EmptyHash",
    type: "error",
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "address",
        name: "player",
        type: "address",
      },
      {
        indexed: false,
        internalType: "uint8",
        name: "challengeType",
        type: "uint8",
      },
      {
        indexed: false,
        internalType: "bytes32",
        name: "contentHash",
        type: "bytes32",
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "timestamp",
        type: "uint256",
      },
    ],
    name: "ChallengeSubmitted",
    type: "event",
  },
  {
    inputs: [
      {
        internalType: "bytes32",
        name: "proofHash",
        type: "bytes32",
      },
    ],
    name: "submitDare",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      {
        internalType: "bytes32",
        name: "answerHash",
        type: "bytes32",
      },
    ],
    name: "submitTruth",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
] as const;
