const express = require('express');
const { body, validationResult } = require('express-validator');
const { ethers } = require('ethers');
const crypto = require('crypto');
const db = require('../models');
const blockchainService = require('../utils/blockchain');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * POST /api/submit
 * Submit a research paper
 */
router.post('/',
  [
    body('title').notEmpty().withMessage('Title is required'),
    body('abstract').optional().isString(),
    body('authors').optional().isArray(),
    body('keywords').optional().isArray(),
    body('ipfsCID').notEmpty().withMessage('IPFS CID is required'),
    body('authorAddress').isEthereumAddress().withMessage('Valid Ethereum address required'),
    body('fileContent').optional().isString()
  ],
  async (req, res) => {
    try {
      // Validate request
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        title,
        abstract,
        authors,
        keywords,
        ipfsCID,
        authorAddress,
        fileContent
      } = req.body;

      logger.info(`📝 Submitting paper: ${title} by ${authorAddress}`);

      // Generate paper hash (in production, this would be the hash of the actual file content)
      const paperHash = fileContent
        ? ethers.keccak256(ethers.toUtf8Bytes(fileContent))
        : ethers.keccak256(ethers.toUtf8Bytes(title + abstract + Date.now()));

      // Check if paper already exists
      const existingPaper = await db.Paper.findOne({ where: { paperHash } });
      if (existingPaper) {
        return res.status(400).json({
          error: 'Paper already submitted',
          paperId: existingPaper.paperId
        });
      }

      // Find or create user
      let user = await db.User.findOne({ where: { walletAddress: authorAddress } });
      if (!user) {
        user = await db.User.create({
          walletAddress: authorAddress,
          role: 'author'
        });
        logger.info(`👤 New user created: ${authorAddress}`);
      }

      // Submit to blockchain (in production, use user's wallet signature)
      // For demo purposes, using a system wallet
      const blockchainResult = await blockchainService.submitPaper(
        paperHash,
        ipfsCID,
        authorAddress,
        process.env.SYSTEM_PRIVATE_KEY || process.env.PRIVATE_KEY
      );

      // Save to database
      const paper = await db.Paper.create({
        paperId: blockchainResult.paperId,
        title,
        abstract,
        authors,
        keywords,
        paperHash,
        ipfsCID,
        authorId: user.id,
        transactionHash: blockchainResult.transactionHash,
        status: 'submitted',
        submittedAt: new Date()
      });

      logger.info(`✅ Paper submitted successfully. DB ID: ${paper.id}, Blockchain ID: ${blockchainResult.paperId}`);

      res.status(201).json({
        success: true,
        message: 'Paper submitted successfully',
        paper: {
          id: paper.id,
          paperId: paper.paperId,
          title: paper.title,
          paperHash,
          ipfsCID,
          status: paper.status
        },
        blockchain: {
          transactionHash: blockchainResult.transactionHash,
          blockNumber: blockchainResult.blockNumber
        }
      });
    } catch (error) {
      logger.error('❌ Paper submission error:', error);
      res.status(500).json({
        error: 'Paper submission failed',
        message: error.message
      });
    }
  }
);

/**
 * GET /api/submit/:paperId
 * Get paper details by blockchain paper ID
 */
router.get('/:paperId', async (req, res) => {
  try {
    const { paperId } = req.params;

    logger.info(`📖 Fetching paper: ${paperId}`);

    const paper = await db.Paper.findOne({
      where: { paperId: parseInt(paperId) },
      include: [
        {
          model: db.User,
          as: 'author',
          attributes: ['walletAddress', 'name', 'institution']
        }
      ]
    });

    if (!paper) {
      return res.status(404).json({ error: 'Paper not found' });
    }

    // Get blockchain data
    const blockchainData = await blockchainService.getPaperDetails(parseInt(paperId));

    res.json({
      success: true,
      paper: {
        ...paper.toJSON(),
        blockchain: blockchainData
      }
    });
  } catch (error) {
    logger.error('❌ Fetch paper error:', error);
    res.status(500).json({
      error: 'Failed to fetch paper',
      message: error.message
    });
  }
});

/**
 * GET /api/submit/author/:authorAddress
 * Get all papers by an author
 */
router.get('/author/:authorAddress', async (req, res) => {
  try {
    const { authorAddress } = req.params;

    logger.info(`📚 Fetching papers for author: ${authorAddress}`);

    const user = await db.User.findOne({ where: { walletAddress: authorAddress } });
    if (!user) {
      return res.json({ success: true, papers: [] });
    }

    const papers = await db.Paper.findAll({
      where: { authorId: user.id },
      order: [['submittedAt', 'DESC']],
      include: [
        {
          model: db.Review,
          as: 'reviews',
          attributes: ['id', 'rating', 'recommendation', 'submittedAt']
        },
        {
          model: db.Decision,
          as: 'decisions',
          attributes: ['id', 'decisionType', 'decidedAt'],
          limit: 1,
          order: [['decidedAt', 'DESC']]
        }
      ]
    });

    res.json({
      success: true,
      count: papers.length,
      papers
    });
  } catch (error) {
    logger.error('❌ Fetch author papers error:', error);
    res.status(500).json({
      error: 'Failed to fetch author papers',
      message: error.message
    });
  }
});

/**
 * POST /api/submit/verify
 * Verify paper hash on blockchain
 */
router.post('/verify',
  [
    body('paperHash').notEmpty().withMessage('Paper hash is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { paperHash } = req.body;

      logger.info(`🔍 Verifying paper hash: ${paperHash}`);

      const result = await blockchainService.verifyPaperHash(paperHash);

      if (result.exists) {
        const paper = await db.Paper.findOne({
          where: { paperId: result.paperId },
          include: [
            {
              model: db.User,
              as: 'author',
              attributes: ['walletAddress', 'name']
            }
          ]
        });

        res.json({
          success: true,
          verified: true,
          paperId: result.paperId,
          paper
        });
      } else {
        res.json({
          success: true,
          verified: false,
          message: 'Paper hash not found on blockchain'
        });
      }
    } catch (error) {
      logger.error('❌ Paper verification error:', error);
      res.status(500).json({
        error: 'Paper verification failed',
        message: error.message
      });
    }
  }
);

module.exports = router;
