import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const BareItCowardModule = buildModule("BareItCowardModule", (m) => {
  const cowardNFT = m.contract("BareItCoward", []);
  return { cowardNFT };
});

export default BareItCowardModule;
