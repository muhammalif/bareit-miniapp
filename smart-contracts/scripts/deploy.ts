import { ethers } from "hardhat";

async function main() {
  console.log("Memulai proses deployment BareItChallenge...");

  // Getting factory from smart contract
  const BareItChallenge = await ethers.getContractFactory("BareItChallenge");

  // Deploying contract
  const bareItChallenge = await BareItChallenge.deploy();

  console.log("Menunggu proses deployment selesai...");
  await bareItChallenge.waitForDeployment();

  const address = await bareItChallenge.getAddress();
  console.log(`✅ BareItChallenge berhasil di-deploy ke alamat (address): ${address}`);
  console.log(`\nSilakan verifikasi contract dengan command berikut:`);
  console.log(`npx hardhat verify --network base_sepolia ${address}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
