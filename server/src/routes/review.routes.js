const express = require('express');
const { body, validationResult } = require('express-validator');
const { ethers } = require('ethers');
const db = require('../models');
const blockchainService = require('../utils/blockchain');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * POST /api/review
 * Submit a review for a paper
 */
router.post('/',
  [
    body('paperId').isInt().withMessage('Valid paper ID is required'),
    body('reviewerAddress').isEthereumAddress().withMessage('Valid Ethereum address required'),
    body('ipfsCID').notEmpty().withMessage('IPFS CID is required'),
    body('rating').optional().isInt({ min: 1, max: 5 }),
    body('recommendation').optional().isIn(['accept', 'minor_revision', 'major_revision', 'reject']),
    body('comments').optional().isString(),
    body('reviewContent').optional().isString()
  ],
  async (req, res) => {
    try {
      // Validate request
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        paperId,
        reviewerAddress,
        ipfsCID,
        rating,
        recommendation,
        comments,
        reviewContent
      } = req.body;

      logger.info(`📝 Recording review for paper ${paperId} by ${reviewerAddress}`);

      // Find paper
      const paper = await db.Paper.findOne({ where: { paperId: parseInt(paperId) } });
      if (!paper) {
        return res.status(404).json({ error: 'Paper not found' });
      }

      // Find or create reviewer
      let reviewer = await db.User.findOne({ where: { walletAddress: reviewerAddress } });
      if (!reviewer) {
        reviewer = await db.User.create({
          walletAddress: reviewerAddress,
          role: 'reviewer'
        });
        logger.info(`👤 New reviewer created: ${reviewerAddress}`);
      }

      // Generate review hash
      const reviewHash = reviewContent
        ? ethers.keccak256(ethers.toUtf8Bytes(reviewContent))
        : ethers.keccak256(ethers.toUtf8Bytes(comments + Date.now()));

      // Record on blockchain
      const blockchainResult = await blockchainService.recordReview(
        parseInt(paperId),
        reviewHash,
        ipfsCID,
        reviewerAddress,
        process.env.SYSTEM_PRIVATE_KEY || process.env.PRIVATE_KEY
      );

      // Save to database
      const review = await db.Review.create({
        reviewId: blockchainResult.reviewId,
        paperId: paper.id,
        reviewerId: reviewer.id,
        reviewHash,
        ipfsCID,
        rating,
        recommendation,
        comments,
        transactionHash: blockchainResult.transactionHash,
        submittedAt: new Date()
      });

      // Update paper status
      if (paper.status === 'submitted') {
        await paper.update({ status: 'under_review' });
      }

      logger.info(`✅ Review recorded successfully. DB ID: ${review.id}, Blockchain ID: ${blockchainResult.reviewId}`);

      res.status(201).json({
        success: true,
        message: 'Review recorded successfully',
        review: {
          id: review.id,
          reviewId: review.reviewId,
          paperId: review.paperId,
          rating,
          recommendation
        },
        blockchain: {
          transactionHash: blockchainResult.transactionHash,
          blockNumber: blockchainResult.blockNumber
        }
      });
    } catch (error) {
      logger.error('❌ Review recording error:', error);
      res.status(500).json({
        error: 'Review recording failed',
        message: error.message
      });
    }
  }
);

/**
 * GET /api/review/paper/:paperId
 * Get all reviews for a paper
 */
router.get('/paper/:paperId', async (req, res) => {
  try {
    const { paperId } = req.params;

    logger.info(`📖 Fetching reviews for paper: ${paperId}`);

    const paper = await db.Paper.findOne({ where: { paperId: parseInt(paperId) } });
    if (!paper) {
      return res.status(404).json({ error: 'Paper not found' });
    }

    const reviews = await db.Review.findAll({
      where: { paperId: paper.id },
      include: [
        {
          model: db.User,
          as: 'reviewer',
          attributes: ['walletAddress', 'name', 'institution']
        }
      ],
      order: [['submittedAt', 'DESC']]
    });

    res.json({
      success: true,
      count: reviews.length,
      reviews
    });
  } catch (error) {
    logger.error('❌ Fetch reviews error:', error);
    res.status(500).json({
      error: 'Failed to fetch reviews',
      message: error.message
    });
  }
});

/**
 * GET /api/review/reviewer/:reviewerAddress
 * Get all reviews by a reviewer
 */
router.get('/reviewer/:reviewerAddress', async (req, res) => {
  try {
    const { reviewerAddress } = req.params;

    logger.info(`📚 Fetching reviews by reviewer: ${reviewerAddress}`);

    const reviewer = await db.User.findOne({ where: { walletAddress: reviewerAddress } });
    if (!reviewer) {
      return res.json({ success: true, reviews: [] });
    }

    const reviews = await db.Review.findAll({
      where: { reviewerId: reviewer.id },
      include: [
        {
          model: db.Paper,
          as: 'paper',
          attributes: ['paperId', 'title', 'status', 'submittedAt']
        }
      ],
      order: [['submittedAt', 'DESC']]
    });

    res.json({
      success: true,
      count: reviews.length,
      reviews
    });
  } catch (error) {
    logger.error('❌ Fetch reviewer reviews error:', error);
    res.status(500).json({
      error: 'Failed to fetch reviewer reviews',
      message: error.message
    });
  }
});

/**
 * GET /api/review/:reviewId
 * Get review details by blockchain review ID
 */
router.get('/:reviewId', async (req, res) => {
  try {
    const { reviewId } = req.params;

    logger.info(`📖 Fetching review: ${reviewId}`);

    const review = await db.Review.findOne({
      where: { reviewId: parseInt(reviewId) },
      include: [
        {
          model: db.User,
          as: 'reviewer',
          attributes: ['walletAddress', 'name', 'institution']
        },
        {
          model: db.Paper,
          as: 'paper',
          attributes: ['paperId', 'title', 'status']
        }
      ]
    });

    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }

    // Get blockchain data
    const blockchainData = await blockchainService.reviewContract.getReview(parseInt(reviewId));

    res.json({
      success: true,
      review: {
        ...review.toJSON(),
        blockchain: {
          paperId: Number(blockchainData.paperId),
          reviewHash: blockchainData.reviewHash,
          ipfsCID: blockchainData.ipfsCID,
          reviewer: blockchainData.reviewer,
          timestamp: Number(blockchainData.timestamp)
        }
      }
    });
  } catch (error) {
    logger.error('❌ Fetch review error:', error);
    res.status(500).json({
      error: 'Failed to fetch review',
      message: error.message
    });
  }
});

module.exports = router;
