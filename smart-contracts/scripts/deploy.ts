import { ethers } from "hardhat";

async function main() {
  console.log("Starting the BareItChallenge deployment process...");

  // Getting factory from smart contract
  const BareItChallenge = await ethers.getContractFactory("BareItChallenge");

  // Deploying contract
  const bareItChallenge = await BareItChallenge.deploy();

  console.log("Waiting for the deployment process to complete...");
  await bareItChallenge.waitForDeployment();

  const address = await bareItChallenge.getAddress();
  console.log(`✅ BareItChallenge successfully deployed to address: ${address}`);
  console.log(`\nPlease verify the contract with the following command:`);
  console.log(`npx hardhat verify --network base_sepolia ${address}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
