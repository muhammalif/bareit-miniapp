import { expect } from "chai";
import hre from "hardhat";
import { BareItCoward } from "../typechain-types/contracts";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("BareItCoward", function () {
  async function deployBareItCowardFixture() {
    const [owner, addr1, addr2] = await hre.ethers.getSigners() as [HardhatEthersSigner, HardhatEthersSigner, HardhatEthersSigner];

    const factory = await hre.ethers.getContractFactory("BareItCoward");
    const contract = (await factory.deploy()) as unknown as BareItCoward;

    return { contract, owner, addr1, addr2 };
  }

  describe("Deployment", function () {
    it("Should set correct name and symbol", async function () {
      const { contract } = await deployBareItCowardFixture();

      expect(await contract.name()).to.equal("BareIt Coward");
      expect(await contract.symbol()).to.equal("COWARD");
    });
  });

  describe("Minting", function () {
    it("Should mint NFT to caller", async function () {
      const { contract, addr1 } = await deployBareItCowardFixture();

      await expect(contract.connect(addr1).mint())
        .to.emit(contract, "Transfer")
        .withArgs(hre.ethers.ZeroAddress, addr1.address, 0);

      expect(await contract.balanceOf(addr1.address)).to.equal(1);
      expect(await contract.ownerOf(0)).to.equal(addr1.address);
    });

    it("Should revert if wallet already minted", async function () {
      const { contract, addr1 } = await deployBareItCowardFixture();

      await contract.connect(addr1).mint();

      await expect(contract.connect(addr1).mint())
        .to.be.revertedWithCustomError(contract, "AlreadyMinted");
    });

    it("Should allow different wallets to mint", async function () {
      const { contract, addr1, addr2 } = await deployBareItCowardFixture();

      await contract.connect(addr1).mint();
      await contract.connect(addr2).mint();

      expect(await contract.balanceOf(addr1.address)).to.equal(1);
      expect(await contract.balanceOf(addr2.address)).to.equal(1);
      expect(await contract.ownerOf(0)).to.equal(addr1.address);
      expect(await contract.ownerOf(1)).to.equal(addr2.address);
    });
  });

  describe("Token URI", function () {
    it("Should return valid base64 encoded JSON", async function () {
      const { contract, addr1 } = await deployBareItCowardFixture();

      await contract.connect(addr1).mint();

      const tokenURI = await contract.tokenURI(0);
      expect(tokenURI).to.include("data:application/json;base64,");

      // Decode and verify structure
      const base64Data = tokenURI.replace("data:application/json;base64,", "");
      const jsonData = Buffer.from(base64Data, "base64").toString();
      const metadata = JSON.parse(jsonData);

      expect(metadata.name).to.equal("BareIt Coward #0");
      expect(metadata.description).to.include("100% onchain proof");
      expect(metadata.image).to.include("data:image/svg+xml;base64,");
    });

    it("Should revert for non-existent token", async function () {
      const { contract } = await deployBareItCowardFixture();

      await expect(contract.tokenURI(999))
        .to.be.revertedWithCustomError(contract, "ERC721NonexistentToken");
    });
  });
});
