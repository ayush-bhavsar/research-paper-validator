const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("SubmissionRegistry", function () {
  let submissionRegistry;
  let owner, author1, author2, admin;

  beforeEach(async function () {
    [owner, author1, author2, admin] = await ethers.getSigners();

    const SubmissionRegistry = await ethers.getContractFactory("SubmissionRegistry");
    submissionRegistry = await SubmissionRegistry.deploy();
    await submissionRegistry.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the correct admin role", async function () {
      const ADMIN_ROLE = await submissionRegistry.ADMIN_ROLE();
      expect(await submissionRegistry.hasRole(ADMIN_ROLE, owner.address)).to.be.true;
    });

    it("Should initialize paper counter to 1", async function () {
      expect(await submissionRegistry.getTotalPapers()).to.equal(0);
    });
  });

  describe("Paper Submission", function () {
    const paperHash = ethers.id("test-paper-content");
    const ipfsCID = "QmTest123456789";

    it("Should submit a paper successfully", async function () {
      await expect(
        submissionRegistry.submitPaper(paperHash, ipfsCID, author1.address)
      )
        .to.emit(submissionRegistry, "PaperSubmitted")
        .withArgs(1, paperHash, ipfsCID, author1.address, await ethers.provider.getBlock('latest').then(b => b.timestamp + 1));

      const paper = await submissionRegistry.getPaper(1);
      expect(paper.paperHash).to.equal(paperHash);
      expect(paper.ipfsCID).to.equal(ipfsCID);
      expect(paper.author).to.equal(author1.address);
    });

    it("Should increment paper counter", async function () {
      await submissionRegistry.submitPaper(paperHash, ipfsCID, author1.address);
      expect(await submissionRegistry.getTotalPapers()).to.equal(1);
    });

    it("Should prevent duplicate paper hash submission", async function () {
      await submissionRegistry.submitPaper(paperHash, ipfsCID, author1.address);
      await expect(
        submissionRegistry.submitPaper(paperHash, ipfsCID, author2.address)
      ).to.be.revertedWith("Paper already submitted");
    });

    it("Should track author's papers", async function () {
      await submissionRegistry.submitPaper(paperHash, ipfsCID, author1.address);
      const paperHash2 = ethers.id("test-paper-content-2");
      await submissionRegistry.submitPaper(paperHash2, "QmTest987654321", author1.address);

      const authorPapers = await submissionRegistry.getAuthorPapers(author1.address);
      expect(authorPapers.length).to.equal(2);
      expect(authorPapers[0]).to.equal(1);
      expect(authorPapers[1]).to.equal(2);
    });

    it("Should grant author role on first submission", async function () {
      const AUTHOR_ROLE = await submissionRegistry.AUTHOR_ROLE();
      expect(await submissionRegistry.hasRole(AUTHOR_ROLE, author1.address)).to.be.false;

      await submissionRegistry.submitPaper(paperHash, ipfsCID, author1.address);
      expect(await submissionRegistry.hasRole(AUTHOR_ROLE, author1.address)).to.be.true;
    });

    it("Should revert with invalid inputs", async function () {
      await expect(
        submissionRegistry.submitPaper(ethers.ZeroHash, ipfsCID, author1.address)
      ).to.be.revertedWith("Invalid paper hash");

      await expect(
        submissionRegistry.submitPaper(paperHash, "", author1.address)
      ).to.be.revertedWith("Invalid IPFS CID");

      await expect(
        submissionRegistry.submitPaper(paperHash, ipfsCID, ethers.ZeroAddress)
      ).to.be.revertedWith("Invalid author address");
    });
  });

  describe("Paper Updates", function () {
    const paperHash = ethers.id("test-paper-content");
    const ipfsCID = "QmTest123456789";
    const newCID = "QmNewTest987654321";

    beforeEach(async function () {
      await submissionRegistry.submitPaper(paperHash, ipfsCID, author1.address);
    });

    it("Should allow author to update paper CID", async function () {
      await expect(
        submissionRegistry.connect(author1).updatePaperCID(1, newCID)
      ).to.emit(submissionRegistry, "PaperUpdated");

      const paper = await submissionRegistry.getPaper(1);
      expect(paper.ipfsCID).to.equal(newCID);
    });

    it("Should allow admin to update paper CID", async function () {
      await submissionRegistry.updatePaperCID(1, newCID);
      const paper = await submissionRegistry.getPaper(1);
      expect(paper.ipfsCID).to.equal(newCID);
    });

    it("Should prevent unauthorized updates", async function () {
      await expect(
        submissionRegistry.connect(author2).updatePaperCID(1, newCID)
      ).to.be.revertedWith("Not authorized");
    });
  });

  describe("Paper Verification", function () {
    const paperHash = ethers.id("test-paper-content");
    const ipfsCID = "QmTest123456789";

    it("Should verify existing paper hash", async function () {
      await submissionRegistry.submitPaper(paperHash, ipfsCID, author1.address);
      const result = await submissionRegistry.verifyPaperHash(paperHash);
      expect(result.exists).to.be.true;
      expect(result.paperId).to.equal(1);
    });

    it("Should return false for non-existent paper hash", async function () {
      const nonExistentHash = ethers.id("non-existent");
      const result = await submissionRegistry.verifyPaperHash(nonExistentHash);
      expect(result.exists).to.be.false;
      expect(result.paperId).to.equal(0);
    });
  });

  describe("Pause Functionality", function () {
    it("Should allow admin to pause and unpause", async function () {
      await submissionRegistry.pause();
      
      const paperHash = ethers.id("test-paper-content");
      await expect(
        submissionRegistry.submitPaper(paperHash, "QmTest", author1.address)
      ).to.be.revertedWithCustomError(submissionRegistry, "EnforcedPause");

      await submissionRegistry.unpause();
      await submissionRegistry.submitPaper(paperHash, "QmTest", author1.address);
    });
  });
});
