const { ethers } = require('ethers');
const logger = require('./logger');

// Import contract ABIs (these will be generated after contract compilation)
const SubmissionRegistryABI = require('../abis/SubmissionRegistry.json');
const ReviewRegistryABI = require('../abis/ReviewRegistry.json');
const DecisionRegistryABI = require('../abis/DecisionRegistry.json');

class BlockchainService {
  constructor() {
    this.provider = new ethers.JsonRpcProvider(process.env.BLOCKCHAIN_RPC_URL);
    
    // Initialize contract instances
    this.submissionContract = new ethers.Contract(
      process.env.SUBMISSION_CONTRACT_ADDRESS,
      SubmissionRegistryABI,
      this.provider
    );

    this.reviewContract = new ethers.Contract(
      process.env.REVIEW_CONTRACT_ADDRESS,
      ReviewRegistryABI,
      this.provider
    );

    this.decisionContract = new ethers.Contract(
      process.env.DECISION_CONTRACT_ADDRESS,
      DecisionRegistryABI,
      this.provider
    );

    logger.info('⛓️  Blockchain service initialized');
  }

  /**
   * Get signer from private key or wallet
   */
  getSigner(privateKey) {
    return new ethers.Wallet(privateKey, this.provider);
  }

  /**
   * Submit paper to blockchain
   */
  async submitPaper(paperHash, ipfsCID, authorAddress, signerPrivateKey) {
    try {
      const signer = this.getSigner(signerPrivateKey);
      const contractWithSigner = this.submissionContract.connect(signer);

      const tx = await contractWithSigner.submitPaper(
        paperHash,
        ipfsCID,
        authorAddress
      );

      logger.info(`📝 Paper submission transaction sent: ${tx.hash}`);
      const receipt = await tx.wait();
      
      // Extract paperId from event
      const event = receipt.logs.find(log => {
        try {
          const parsed = contractWithSigner.interface.parseLog(log);
          return parsed.name === 'PaperSubmitted';
        } catch {
          return false;
        }
      });

      const parsedEvent = contractWithSigner.interface.parseLog(event);
      const paperId = parsedEvent.args.paperId;

      logger.info(`✅ Paper submitted on-chain. Paper ID: ${paperId}, Tx: ${receipt.hash}`);

      return {
        paperId: Number(paperId),
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber
      };
    } catch (error) {
      logger.error('❌ Blockchain submission error:', error);
      throw new Error(`Blockchain submission failed: ${error.message}`);
    }
  }

  /**
   * Record review on blockchain
   */
  async recordReview(paperId, reviewHash, ipfsCID, reviewerAddress, signerPrivateKey) {
    try {
      const signer = this.getSigner(signerPrivateKey);
      const contractWithSigner = this.reviewContract.connect(signer);

      const tx = await contractWithSigner.recordReview(
        paperId,
        reviewHash,
        ipfsCID,
        reviewerAddress
      );

      logger.info(`📝 Review transaction sent: ${tx.hash}`);
      const receipt = await tx.wait();

      // Extract reviewId from event
      const event = receipt.logs.find(log => {
        try {
          const parsed = contractWithSigner.interface.parseLog(log);
          return parsed.name === 'ReviewRecorded';
        } catch {
          return false;
        }
      });

      const parsedEvent = contractWithSigner.interface.parseLog(event);
      const reviewId = parsedEvent.args.reviewId;

      logger.info(`✅ Review recorded on-chain. Review ID: ${reviewId}, Tx: ${receipt.hash}`);

      return {
        reviewId: Number(reviewId),
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber
      };
    } catch (error) {
      logger.error('❌ Blockchain review recording error:', error);
      throw new Error(`Blockchain review recording failed: ${error.message}`);
    }
  }

  /**
   * Record decision on blockchain
   */
  async recordDecision(paperId, decisionCode, noteCID, editorAddress, signerPrivateKey) {
    try {
      const signer = this.getSigner(signerPrivateKey);
      const contractWithSigner = this.decisionContract.connect(signer);

      const tx = await contractWithSigner.recordDecision(
        paperId,
        decisionCode,
        noteCID || '',
        editorAddress
      );

      logger.info(`📝 Decision transaction sent: ${tx.hash}`);
      const receipt = await tx.wait();

      // Extract decisionId from event
      const event = receipt.logs.find(log => {
        try {
          const parsed = contractWithSigner.interface.parseLog(log);
          return parsed.name === 'DecisionRecorded';
        } catch {
          return false;
        }
      });

      const parsedEvent = contractWithSigner.interface.parseLog(event);
      const decisionId = parsedEvent.args.decisionId;

      logger.info(`✅ Decision recorded on-chain. Decision ID: ${decisionId}, Tx: ${receipt.hash}`);

      return {
        decisionId: Number(decisionId),
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber
      };
    } catch (error) {
      logger.error('❌ Blockchain decision recording error:', error);
      throw new Error(`Blockchain decision recording failed: ${error.message}`);
    }
  }

  /**
   * Verify paper hash on blockchain
   */
  async verifyPaperHash(paperHash) {
    try {
      const result = await this.submissionContract.verifyPaperHash(paperHash);
      return {
        exists: result.exists,
        paperId: Number(result.paperId)
      };
    } catch (error) {
      logger.error('❌ Paper hash verification error:', error);
      throw new Error(`Paper hash verification failed: ${error.message}`);
    }
  }

  /**
   * Get paper details from blockchain
   */
  async getPaperDetails(paperId) {
    try {
      const paper = await this.submissionContract.getPaper(paperId);
      return {
        paperHash: paper.paperHash,
        ipfsCID: paper.ipfsCID,
        author: paper.author,
        timestamp: Number(paper.timestamp)
      };
    } catch (error) {
      logger.error('❌ Get paper details error:', error);
      throw new Error(`Failed to get paper details: ${error.message}`);
    }
  }

  /**
   * Get all events for a paper (audit trail)
   */
  async getPaperAuditTrail(paperId) {
    try {
      const currentBlock = await this.provider.getBlockNumber();
      const fromBlock = 0; // Or store deployment block

      // Get submission event
      const submissionFilter = this.submissionContract.filters.PaperSubmitted(paperId);
      const submissionEvents = await this.submissionContract.queryFilter(
        submissionFilter,
        fromBlock,
        currentBlock
      );

      // Get review events
      const reviewFilter = this.reviewContract.filters.ReviewRecorded(null, paperId);
      const reviewEvents = await this.reviewContract.queryFilter(
        reviewFilter,
        fromBlock,
        currentBlock
      );

      // Get decision events
      const decisionFilter = this.decisionContract.filters.DecisionRecorded(null, paperId);
      const decisionEvents = await this.decisionContract.queryFilter(
        decisionFilter,
        fromBlock,
        currentBlock
      );

      return {
        submissions: submissionEvents.map(e => this.formatEvent(e, 'submission')),
        reviews: reviewEvents.map(e => this.formatEvent(e, 'review')),
        decisions: decisionEvents.map(e => this.formatEvent(e, 'decision'))
      };
    } catch (error) {
      logger.error('❌ Get audit trail error:', error);
      throw new Error(`Failed to get audit trail: ${error.message}`);
    }
  }

  /**
   * Format blockchain event
   */
  formatEvent(event, type) {
    return {
      type,
      transactionHash: event.transactionHash,
      blockNumber: event.blockNumber,
      args: event.args,
      timestamp: event.args.timestamp ? Number(event.args.timestamp) : null
    };
  }
}

module.exports = new BlockchainService();
