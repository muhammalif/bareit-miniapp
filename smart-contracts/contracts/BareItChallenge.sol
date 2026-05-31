// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title BareItChallenge
/// @notice Immutable onchain proof storage for Truth and Dare game events.
///         Emits events only — no state writes — optimized for Base L2 gas costs.
contract BareItChallenge {
    error EmptyHash();

    // challengeType: 0 = Truth, 1 = Dare
    event ChallengeSubmitted(
        address indexed player,
        uint8 challengeType,
        bytes32 contentHash,
        uint256 timestamp
    );

    /// @notice Store a proof of a Truth answer onchain
    /// @param answerHash keccak256 hash of the answer text
    function submitTruth(bytes32 answerHash) external {
        if (answerHash == bytes32(0)) revert EmptyHash();
        emit ChallengeSubmitted(msg.sender, 0, answerHash, block.timestamp);
    }

    /// @notice Store a proof of a Dare action onchain
    /// @param proofHash keccak256 hash of the evidence description
    function submitDare(bytes32 proofHash) external {
        if (proofHash == bytes32(0)) revert EmptyHash();
        emit ChallengeSubmitted(msg.sender, 1, proofHash, block.timestamp);
    }
}
