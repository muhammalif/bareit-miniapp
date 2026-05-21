import { expect } from "chai";
import hre from "hardhat";
import { keccak256, toUtf8Bytes } from "ethers";
import { BareItChallenge } from "../typechain-types/contracts";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("BareItChallenge V2", function () {
  async function deployBareItChallengeFixture() {
    const [owner, otherAccount] = await hre.ethers.getSigners() as [HardhatEthersSigner, HardhatEthersSigner];

    const factory = await hre.ethers.getContractFactory("BareItChallenge");
    const contract = (await factory.deploy()) as unknown as BareItChallenge;

    return { contract, owner, otherAccount };
  }

  describe("submitTruth", function () {
    it("Should emit ChallengeSubmitted event with msg.sender", async function () {
      const { contract, owner } = await deployBareItChallengeFixture();

      const answerHash = keccak256(toUtf8Bytes("My Truth Answer"));

      await expect(contract.submitTruth(answerHash))
        .to.emit(contract, "ChallengeSubmitted")
        .withArgs(owner.address, 0, answerHash, (val: bigint) => val > 0n);
    });

    it("Should revert if answerHash is empty", async function () {
      const { contract } = await deployBareItChallengeFixture();

      await expect(
        contract.submitTruth("0x0000000000000000000000000000000000000000000000000000000000000000")
      ).to.be.revertedWithCustomError(contract, "EmptyHash");
    });

    it("Should accept valid hash from any sender", async function () {
      const { contract, otherAccount } = await deployBareItChallengeFixture();

      const answerHash = keccak256(toUtf8Bytes("Another Answer"));

      await expect(contract.connect(otherAccount).submitTruth(answerHash))
        .to.emit(contract, "ChallengeSubmitted")
        .withArgs(otherAccount.address, 0, answerHash, (val: bigint) => val > 0n);
    });
  });

  describe("submitDare", function () {
    it("Should emit ChallengeSubmitted event with msg.sender", async function () {
      const { contract, owner } = await deployBareItChallengeFixture();

      const proofHash = keccak256(toUtf8Bytes("My Dare Proof"));

      await expect(contract.submitDare(proofHash))
        .to.emit(contract, "ChallengeSubmitted")
        .withArgs(owner.address, 1, proofHash, (val: bigint) => val > 0n);
    });

    it("Should revert if proofHash is empty", async function () {
      const { contract } = await deployBareItChallengeFixture();

      await expect(
        contract.submitDare("0x0000000000000000000000000000000000000000000000000000000000000000")
      ).to.be.revertedWithCustomError(contract, "EmptyHash");
    });

    it("Should accept valid hash from any sender", async function () {
      const { contract, otherAccount } = await deployBareItChallengeFixture();

      const proofHash = keccak256(toUtf8Bytes("Another Proof"));

      await expect(contract.connect(otherAccount).submitDare(proofHash))
        .to.emit(contract, "ChallengeSubmitted")
        .withArgs(otherAccount.address, 1, proofHash, (val: bigint) => val > 0n);
    });
  });
});
