#!/bin/bash
# deploy-bareit-challenge-v2.sh
# Deploy BareItChallenge v2 (wallet-based, no fid)
#
# Usage:
#   PRIVATE_KEY=0x... bash deploy-bareit-challenge-v2.sh [testnet|mainnet]
#
# Requirements: Foundry (cast + forge) installed
#   curl -L https://foundry.paradigm.xyz | bash && foundryup

set -e

NETWORK=${1:-testnet}

if [ "$NETWORK" = "mainnet" ]; then
  RPC_URL="https://mainnet.base.org"
  echo "🚀 Deploying to BASE MAINNET"
else
  RPC_URL="https://sepolia.base.org"
  echo "🚀 Deploying to BASE SEPOLIA (testnet)"
fi

if [ -z "$PRIVATE_KEY" ]; then
  echo "❌ Error: PRIVATE_KEY env var required"
  echo "Usage: PRIVATE_KEY=0x... bash deploy-bareit-challenge-v2.sh [testnet|mainnet]"
  exit 1
fi

# Deploy
OUTPUT=$(forge create contracts/BareItChallenge.sol:BareItChallenge \
  --rpc-url "$RPC_URL" \
  --private-key "$PRIVATE_KEY" \
  --broadcast 2>&1)

echo "$OUTPUT"

# Extract deployed address
DEPLOYED_ADDRESS=$(echo "$OUTPUT" | grep "Deployed to:" | awk '{print $NF}')

if [ -z "$DEPLOYED_ADDRESS" ]; then
  echo "❌ Deploy failed — check output above"
  exit 1
fi

echo ""
echo "✅ BareItChallenge v2 deployed!"
echo "📍 Address: $DEPLOYED_ADDRESS"
echo ""
echo "👉 Next: Update app/lib/constants.ts"
echo "   BAREIT_CONTRACT_ADDRESS = '$DEPLOYED_ADDRESS' as \`0x\${string}\`"
echo ""
echo "👉 Next: Update app/hooks/useOnchainSubmit.ts"
echo "   Remove effectiveFid derivation — contract v2 uses msg.sender"
