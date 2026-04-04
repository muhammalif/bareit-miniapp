import { expect } from "chai";
import hre from "hardhat";
import { keccak256, toUtf8Bytes } from "ethers";

describe("BareItChallenge", function () {
  async function deployBareItChallengeFixture() {
    const [owner, otherAccount] = await hre.ethers.getSigners();

    const BareItChallenge = await hre.ethers.getContractFactory("BareItChallenge");
    const contract = await BareItChallenge.deploy();

    return { contract, owner, otherAccount };
  }

  describe("submitTruth", function () {
    it("Should emit ChallengeSubmitted event correctly", async function () {
      const { contract, owner } = await deployBareItChallengeFixture();

      const fid = 12345;
      const answerHash = keccak256(toUtf8Bytes("My Truth Answer"));

      await expect(contract.submitTruth(fid, answerHash))
        .to.emit(contract, "ChallengeSubmitted")
        .withArgs(fid, 0, answerHash, (val: any) => val > 0);
    });

    it("Should revert if fid is 0", async function () {
      const { contract } = await deployBareItChallengeFixture();

      const answerHash = keccak256(toUtf8Bytes("My Truth Answer"));

      await expect(contract.submitTruth(0, answerHash)).to.be.revertedWithCustomError(
        contract,
        "InvalidFid"
      );
    });

    it("Should revert if answerHash is empty", async function () {
      const { contract } = await deployBareItChallengeFixture();

      await expect(
        contract.submitTruth(12345, "0x0000000000000000000000000000000000000000000000000000000000000000")
      ).to.be.revertedWithCustomError(contract, "EmptyHash");
    });
  });

  describe("submitDare", function () {
    it("Should emit ChallengeSubmitted event correctly", async function () {
      const { contract, owner } = await deployBareItChallengeFixture();

      const fid = 67890;
      const proofHash = keccak256(toUtf8Bytes("My Dare Proof"));

      await expect(contract.submitDare(fid, proofHash))
        .to.emit(contract, "ChallengeSubmitted")
        .withArgs(fid, 1, proofHash, (val: any) => val > 0);
    });

    it("Should revert if fid is 0", async function () {
      const { contract } = await deployBareItChallengeFixture();

      const proofHash = keccak256(toUtf8Bytes("My Dare Proof"));

      await expect(contract.submitDare(0, proofHash)).to.be.revertedWithCustomError(
        contract,
        "InvalidFid"
      );
    });

    it("Should revert if proofHash is empty", async function () {
      const { contract } = await deployBareItChallengeFixture();

      await expect(
        contract.submitDare(67890, "0x0000000000000000000000000000000000000000000000000000000000000000")
      ).to.be.revertedWithCustomError(contract, "EmptyHash");
    });
  });
});
