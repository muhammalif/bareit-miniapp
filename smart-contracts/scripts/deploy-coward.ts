import { ethers } from "hardhat";
import hre from "hardhat";

async function main() {
  const networkName = hre.network.name;
  const [deployer] = await ethers.getSigners();

  console.log(`\n🚀 Deploying BareItCoward to: ${networkName}`);
  console.log(`👤 Deployer: ${deployer.address}`);
  console.log(`💰 Balance: ${ethers.formatEther(await deployer.provider.getBalance(deployer.address))} ETH\n`);

  const nonce = await deployer.getNonce();
  console.log(`📝 Current nonce: ${nonce}`);

  console.log("\n1️⃣ Deploying BareItCoward NFT...");
  const BareItCoward = await ethers.getContractFactory("BareItCoward");
  const bareItCoward = await BareItCoward.deploy({ nonce });
  await bareItCoward.waitForDeployment();
  const cowardAddress = await bareItCoward.getAddress();
  console.log(`   ✅ BareItCoward: ${cowardAddress}`);

  console.log(`\n🔍 VERIFICATION COMMAND:`);
  console.log(`   npx hardhat verify --network ${networkName} ${cowardAddress}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
