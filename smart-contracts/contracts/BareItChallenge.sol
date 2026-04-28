// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title BareItChallenge
 * @dev Immutable proof storage for Truth and Dare game in Farcaster MiniApp.
 * Optimized for Base L2 to minimize gas costs.
 * 
 * v2 - Migrated to wallet-based auth (No FID)
 */
contract BareItChallenge {
    // Custom errors
    error EmptyHash();

    // Event definition
    // challengeType: 0: Truth, 1: Dare
    event ChallengeSubmitted(
        address indexed player,
        uint8 challengeType,
        bytes32 contentHash,
        uint256 timestamp
    );

    /**
     * @notice Storing proof of Truth answers on-chain
     * @param answerHash Hash (keccak256) from Truth answer
     */
    function submitTruth(bytes32 answerHash) external {
        if (answerHash == bytes32(0)) revert EmptyHash();

        emit ChallengeSubmitted(msg.sender, 0, answerHash, block.timestamp);
    }

    /**
     * @notice Storing proof of Dare answer on-chain
     * @param proofHash Hash (keccak256) of the evidence Dare
     */
    function submitDare(bytes32 proofHash) external {
        if (proofHash == bytes32(0)) revert EmptyHash();

        emit ChallengeSubmitted(msg.sender, 1, proofHash, block.timestamp);
    }
}
