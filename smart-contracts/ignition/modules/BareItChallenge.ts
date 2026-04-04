import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const BareItChallengeModule = buildModule("BareItChallengeModule", (m) => {
  const challenge = m.contract("BareItChallenge");

  return { challenge };
});

export default BareItChallengeModule;
