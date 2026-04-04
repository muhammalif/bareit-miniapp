export const BAREIT_CHALLENGE_ABI = [
  {
    inputs: [],
    name: "EmptyHash",
    type: "error",
  },
  {
    inputs: [],
    name: "InvalidFid",
    type: "error",
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "uint256",
        name: "fid",
        type: "uint256",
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
        internalType: "uint256",
        name: "fid",
        type: "uint256",
      },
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
        internalType: "uint256",
        name: "fid",
        type: "uint256",
      },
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
