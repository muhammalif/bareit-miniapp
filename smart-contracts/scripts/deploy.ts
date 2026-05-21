import { ethers } from "hardhat";
import hre from "hardhat";

async function main() {
  const networkName = hre.network.name;
  const [deployer] = await ethers.getSigners();

  console.log(`\n🚀 Deploying to: ${networkName}`);
  console.log(`👤 Deployer: ${deployer.address}`);
  console.log(`💰 Balance: ${ethers.formatEther(await deployer.provider.getBalance(deployer.address))} ETH\n`);

  // Deploy BareItChallenge
  console.log("1️⃣ Deploying BareItChallenge...");
  const BareItChallenge = await ethers.getContractFactory("BareItChallenge");
  const bareItChallenge = await BareItChallenge.deploy();
  await bareItChallenge.waitForDeployment();
  const challengeAddress = await bareItChallenge.getAddress();
  console.log(`   ✅ BareItChallenge: ${challengeAddress}`);

  // Deploy BareItCoward
  console.log("\n2️⃣ Deploying BareItCoward NFT...");
  const BareItCoward = await ethers.getContractFactory("BareItCoward");
  const bareItCoward = await BareItCoward.deploy();
  await bareItCoward.waitForDeployment();
  const cowardAddress = await bareItCoward.getAddress();
  console.log(`   ✅ BareItCoward: ${cowardAddress}`);

  // Summary
  console.log(`\n📋 DEPLOYMENT SUMMARY`);
  console.log(`   Network: ${networkName}`);
  console.log(`   Deployer: ${deployer.address}`);
  console.log(`\n   Contracts:`);
  console.log(`   - BareItChallenge: ${challengeAddress}`);
  console.log(`   - BareItCoward:    ${cowardAddress}`);

  // Verification commands
  console.log(`\n🔍 VERIFICATION COMMANDS:`);
  console.log(`   npx hardhat verify --network ${networkName} ${challengeAddress}`);
  console.log(`   npx hardhat verify --network ${networkName} ${cowardAddress}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
