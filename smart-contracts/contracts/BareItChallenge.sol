// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title BareItChallenge
 * @dev Immutable proof storage for Truth and Dare game in Farcaster MiniApp.
 * Optimized for Base L2 to minimize gas costs.
 */
contract BareItChallenge {
    // Custom errors
    error InvalidFid();
    error EmptyHash();

    // Event definition
    // challengeType: 0: Truth, 1: Dare
    event ChallengeSubmitted(
        uint256 indexed fid,
        uint8 challengeType,
        bytes32 contentHash,
        uint256 timestamp
    );

    /**
     * @notice Storing proof of Truth answers on-chain
     * @param fid User Farcaster ID
     * @param answerHash Hash (keccak256) from Truth answer
     */
    function submitTruth(uint256 fid, bytes32 answerHash) external {
        if (fid == 0) revert InvalidFid();
        if (answerHash == bytes32(0)) revert EmptyHash();

        emit ChallengeSubmitted(fid, 0, answerHash, block.timestamp);
    }

    /**
     * @notice Storing proof of Dare answer on-chain
     * @param fid User Farcaster ID
     * @param proofHash Hash (keccak256) of the evidence Dare
     */
    function submitDare(uint256 fid, bytes32 proofHash) external {
        if (fid == 0) revert InvalidFid();
        if (proofHash == bytes32(0)) revert EmptyHash();

        emit ChallengeSubmitted(fid, 1, proofHash, block.timestamp);
    }
}
