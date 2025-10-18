const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../models');
const blockchainService = require('../utils/blockchain');
const logger = require('../utils/logger');

const router = express.Router();

// Decision code mapping
const DECISION_CODES = {
  pending: 0,
  accepted: 1,
  rejected: 2,
  revision_required: 3
};

const DECISION_TYPES = ['pending', 'accepted', 'rejected', 'revision_required'];

/**
 * POST /api/decision
 * Record editorial decision for a paper
 */
router.post('/',
  [
    body('paperId').isInt().withMessage('Valid paper ID is required'),
    body('editorAddress').isEthereumAddress().withMessage('Valid Ethereum address required'),
    body('decisionType').isIn(DECISION_TYPES).withMessage('Valid decision type required'),
    body('notes').optional().isString(),
    body('noteCID').optional().isString()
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
        editorAddress,
        decisionType,
        notes,
        noteCID
      } = req.body;

      logger.info(`⚖️  Recording decision for paper ${paperId}: ${decisionType} by ${editorAddress}`);

      // Find paper
      const paper = await db.Paper.findOne({ where: { paperId: parseInt(paperId) } });
      if (!paper) {
        return res.status(404).json({ error: 'Paper not found' });
      }

      // Find or create editor
      let editor = await db.User.findOne({ where: { walletAddress: editorAddress } });
      if (!editor) {
        editor = await db.User.create({
          walletAddress: editorAddress,
          role: 'editor'
        });
        logger.info(`👤 New editor created: ${editorAddress}`);
      }

      // Get decision code
      const decisionCode = DECISION_CODES[decisionType];

      // Record on blockchain
      const blockchainResult = await blockchainService.recordDecision(
        parseInt(paperId),
        decisionCode,
        noteCID || '',
        editorAddress,
        process.env.SYSTEM_PRIVATE_KEY || process.env.PRIVATE_KEY
      );

      // Save to database
      const decision = await db.Decision.create({
        decisionId: blockchainResult.decisionId,
        paperId: paper.id,
        editorId: editor.id,
        decisionCode,
        decisionType,
        noteCID,
        notes,
        transactionHash: blockchainResult.transactionHash,
        decidedAt: new Date()
      });

      // Update paper status
      await paper.update({ status: decisionType });

      logger.info(`✅ Decision recorded successfully. DB ID: ${decision.id}, Blockchain ID: ${blockchainResult.decisionId}`);

      res.status(201).json({
        success: true,
        message: 'Decision recorded successfully',
        decision: {
          id: decision.id,
          decisionId: decision.decisionId,
          paperId: decision.paperId,
          decisionType,
          decisionCode
        },
        blockchain: {
          transactionHash: blockchainResult.transactionHash,
          blockNumber: blockchainResult.blockNumber
        }
      });
    } catch (error) {
      logger.error('❌ Decision recording error:', error);
      res.status(500).json({
        error: 'Decision recording failed',
        message: error.message
      });
    }
  }
);

/**
 * GET /api/decision/paper/:paperId
 * Get all decisions for a paper
 */
router.get('/paper/:paperId', async (req, res) => {
  try {
    const { paperId } = req.params;

    logger.info(`📖 Fetching decisions for paper: ${paperId}`);

    const paper = await db.Paper.findOne({ where: { paperId: parseInt(paperId) } });
    if (!paper) {
      return res.status(404).json({ error: 'Paper not found' });
    }

    const decisions = await db.Decision.findAll({
      where: { paperId: paper.id },
      include: [
        {
          model: db.User,
          as: 'editor',
          attributes: ['walletAddress', 'name', 'institution']
        }
      ],
      order: [['decidedAt', 'DESC']]
    });

    res.json({
      success: true,
      count: decisions.length,
      decisions
    });
  } catch (error) {
    logger.error('❌ Fetch decisions error:', error);
    res.status(500).json({
      error: 'Failed to fetch decisions',
      message: error.message
    });
  }
});

/**
 * GET /api/decision/editor/:editorAddress
 * Get all decisions by an editor
 */
router.get('/editor/:editorAddress', async (req, res) => {
  try {
    const { editorAddress } = req.params;

    logger.info(`📚 Fetching decisions by editor: ${editorAddress}`);

    const editor = await db.User.findOne({ where: { walletAddress: editorAddress } });
    if (!editor) {
      return res.json({ success: true, decisions: [] });
    }

    const decisions = await db.Decision.findAll({
      where: { editorId: editor.id },
      include: [
        {
          model: db.Paper,
          as: 'paper',
          attributes: ['paperId', 'title', 'status', 'submittedAt']
        }
      ],
      order: [['decidedAt', 'DESC']]
    });

    res.json({
      success: true,
      count: decisions.length,
      decisions
    });
  } catch (error) {
    logger.error('❌ Fetch editor decisions error:', error);
    res.status(500).json({
      error: 'Failed to fetch editor decisions',
      message: error.message
    });
  }
});

/**
 * GET /api/decision/:decisionId
 * Get decision details by blockchain decision ID
 */
router.get('/:decisionId', async (req, res) => {
  try {
    const { decisionId } = req.params;

    logger.info(`📖 Fetching decision: ${decisionId}`);

    const decision = await db.Decision.findOne({
      where: { decisionId: parseInt(decisionId) },
      include: [
        {
          model: db.User,
          as: 'editor',
          attributes: ['walletAddress', 'name', 'institution']
        },
        {
          model: db.Paper,
          as: 'paper',
          attributes: ['paperId', 'title', 'status']
        }
      ]
    });

    if (!decision) {
      return res.status(404).json({ error: 'Decision not found' });
    }

    // Get blockchain data
    const blockchainData = await blockchainService.decisionContract.getDecision(parseInt(decisionId));

    res.json({
      success: true,
      decision: {
        ...decision.toJSON(),
        blockchain: {
          paperId: Number(blockchainData.paperId),
          decisionCode: Number(blockchainData.decisionCode),
          noteCID: blockchainData.noteCID,
          editor: blockchainData.editor,
          timestamp: Number(blockchainData.timestamp)
        }
      }
    });
  } catch (error) {
    logger.error('❌ Fetch decision error:', error);
    res.status(500).json({
      error: 'Failed to fetch decision',
      message: error.message
    });
  }
});

module.exports = router;
