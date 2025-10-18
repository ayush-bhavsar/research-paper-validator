const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("🚀 Starting deployment to", hre.network.name);

  // Get the deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("📝 Deploying contracts with account:", deployer.address);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("💰 Account balance:", hre.ethers.formatEther(balance), "MATIC");

  // Deploy SubmissionRegistry
  console.log("\n📄 Deploying SubmissionRegistry...");
  const SubmissionRegistry = await hre.ethers.getContractFactory("SubmissionRegistry");
  const submissionRegistry = await SubmissionRegistry.deploy();
  await submissionRegistry.waitForDeployment();
  const submissionAddress = await submissionRegistry.getAddress();
  console.log("✅ SubmissionRegistry deployed to:", submissionAddress);

  // Deploy ReviewRegistry
  console.log("\n📝 Deploying ReviewRegistry...");
  const ReviewRegistry = await hre.ethers.getContractFactory("ReviewRegistry");
  const reviewRegistry = await ReviewRegistry.deploy();
  await reviewRegistry.waitForDeployment();
  const reviewAddress = await reviewRegistry.getAddress();
  console.log("✅ ReviewRegistry deployed to:", reviewAddress);

  // Deploy DecisionRegistry
  console.log("\n⚖️  Deploying DecisionRegistry...");
  const DecisionRegistry = await hre.ethers.getContractFactory("DecisionRegistry");
  const decisionRegistry = await DecisionRegistry.deploy();
  await decisionRegistry.waitForDeployment();
  const decisionAddress = await decisionRegistry.getAddress();
  console.log("✅ DecisionRegistry deployed to:", decisionAddress);

  // Save deployment addresses
  const deploymentInfo = {
    network: hre.network.name,
    chainId: (await hre.ethers.provider.getNetwork()).chainId.toString(),
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      SubmissionRegistry: submissionAddress,
      ReviewRegistry: reviewAddress,
      DecisionRegistry: decisionAddress
    }
  };

  const deploymentsDir = path.join(__dirname, "../deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir);
  }

  const deploymentFile = path.join(
    deploymentsDir,
    `${hre.network.name}-${Date.now()}.json`
  );
  fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
  console.log("\n💾 Deployment info saved to:", deploymentFile);

  // Save latest deployment for easy access
  const latestFile = path.join(deploymentsDir, `${hre.network.name}-latest.json`);
  fs.writeFileSync(latestFile, JSON.stringify(deploymentInfo, null, 2));
  console.log("💾 Latest deployment saved to:", latestFile);

  console.log("\n🎉 Deployment completed successfully!");
  console.log("\n📋 Contract Addresses:");
  console.log("   SubmissionRegistry:", submissionAddress);
  console.log("   ReviewRegistry:", reviewAddress);
  console.log("   DecisionRegistry:", decisionAddress);

  // Wait for block confirmations before verification
  if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
    console.log("\n⏳ Waiting for block confirmations...");
    await submissionRegistry.deploymentTransaction().wait(6);
    await reviewRegistry.deploymentTransaction().wait(6);
    await decisionRegistry.deploymentTransaction().wait(6);

    console.log("\n🔍 Verifying contracts on PolygonScan...");
    try {
      await hre.run("verify:verify", {
        address: submissionAddress,
        constructorArguments: []
      });
      console.log("✅ SubmissionRegistry verified");
    } catch (error) {
      console.log("⚠️  SubmissionRegistry verification failed:", error.message);
    }

    try {
      await hre.run("verify:verify", {
        address: reviewAddress,
        constructorArguments: []
      });
      console.log("✅ ReviewRegistry verified");
    } catch (error) {
      console.log("⚠️  ReviewRegistry verification failed:", error.message);
    }

    try {
      await hre.run("verify:verify", {
        address: decisionAddress,
        constructorArguments: []
      });
      console.log("✅ DecisionRegistry verified");
    } catch (error) {
      console.log("⚠️  DecisionRegistry verification failed:", error.message);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
