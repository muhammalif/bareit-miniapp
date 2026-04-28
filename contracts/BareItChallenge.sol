// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * BareItChallenge v2 — Wallet-based (Phase 2 Migration)
 *
 * Changes from v1:
 * - Removed `fid` param entirely — uses msg.sender as identifier
 * - No InvalidFid error possible
 * - Compatible with standard wallet-based auth (SIWE)
 *
 * Deploy on Base Sepolia (testnet) and Base Mainnet
 */
contract BareItChallenge {
    // --- Errors ---
    error EmptyHash();

    // --- Events ---
    event ChallengeSubmitted(
        address indexed player,
        uint8 challengeType,   // 0 = Truth, 1 = Dare
        bytes32 contentHash,
        uint256 timestamp
    );

    // --- Functions ---

    /**
     * @notice Submit a Truth answer onchain as proof
     * @param answerHash keccak256 of the answer text
     */
    function submitTruth(bytes32 answerHash) external {
        if (answerHash == bytes32(0)) revert EmptyHash();
        emit ChallengeSubmitted(msg.sender, 0, answerHash, block.timestamp);
    }

    /**
     * @notice Submit a Dare completion onchain as proof
     * @param proofHash keccak256 of the dare content
     */
    function submitDare(bytes32 proofHash) external {
        if (proofHash == bytes32(0)) revert EmptyHash();
        emit ChallengeSubmitted(msg.sender, 1, proofHash, block.timestamp);
    }
}
