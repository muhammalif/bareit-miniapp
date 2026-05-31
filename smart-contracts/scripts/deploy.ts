import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);
  console.log("Balance:", (await deployer.provider.getBalance(deployer.address)).toString());

  const Challenge = await ethers.getContractFactory("BareItChallenge");
  const challenge = await Challenge.deploy();
  await challenge.waitForDeployment();
  console.log("BareItChallenge deployed to:", await challenge.getAddress());

  const Coward = await ethers.getContractFactory("BareItCoward");
  const coward = await Coward.deploy();
  await coward.waitForDeployment();
  console.log("BareItCoward deployed to:", await coward.getAddress());

  console.log("\n--- Deployment Summary ---");
  console.log(`BareItChallenge: ${await challenge.getAddress()}`);
  console.log(`BareItCoward: ${await coward.getAddress()}`);

  console.log("\nVerification commands:");
  console.log(`npx hardhat verify --network base_sepolia ${await challenge.getAddress()}`);
  console.log(`npx hardhat verify --network base_sepolia ${await coward.getAddress()}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
