const express = require('express');
const db = require('../models');
const blockchainService = require('../utils/blockchain');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * GET /api/audit/:paperId
 * Get complete audit trail for a paper (all blockchain events + DB records)
 */
router.get('/:paperId', async (req, res) => {
  try {
    const { paperId } = req.params;

    logger.info(`🔍 Fetching audit trail for paper: ${paperId}`);

    // Get paper from database
    const paper = await db.Paper.findOne({
      where: { paperId: parseInt(paperId) },
      include: [
        {
          model: db.User,
          as: 'author',
          attributes: ['walletAddress', 'name', 'email', 'institution']
        }
      ]
    });

    if (!paper) {
      return res.status(404).json({ error: 'Paper not found' });
    }

    // Get all reviews
    const reviews = await db.Review.findAll({
      where: { paperId: paper.id },
      include: [
        {
          model: db.User,
          as: 'reviewer',
          attributes: ['walletAddress', 'name', 'institution']
        }
      ],
      order: [['submittedAt', 'ASC']]
    });

    // Get all decisions
    const decisions = await db.Decision.findAll({
      where: { paperId: paper.id },
      include: [
        {
          model: db.User,
          as: 'editor',
          attributes: ['walletAddress', 'name', 'institution']
        }
      ],
      order: [['decidedAt', 'ASC']]
    });

    // Get blockchain events
    const blockchainEvents = await blockchainService.getPaperAuditTrail(parseInt(paperId));

    // Create comprehensive timeline
    const timeline = [
      {
        type: 'submission',
        timestamp: paper.submittedAt,
        data: {
          paperId: paper.paperId,
          title: paper.title,
          author: paper.author,
          ipfsCID: paper.ipfsCID,
          paperHash: paper.paperHash,
          transactionHash: paper.transactionHash
        },
        blockchain: blockchainEvents.submissions[0]
      },
      ...reviews.map((review, index) => ({
        type: 'review',
        timestamp: review.submittedAt,
        data: {
          reviewId: review.reviewId,
          reviewer: review.reviewer,
          rating: review.rating,
          recommendation: review.recommendation,
          ipfsCID: review.ipfsCID,
          transactionHash: review.transactionHash
        },
        blockchain: blockchainEvents.reviews[index]
      })),
      ...decisions.map((decision, index) => ({
        type: 'decision',
        timestamp: decision.decidedAt,
        data: {
          decisionId: decision.decisionId,
          editor: decision.editor,
          decisionType: decision.decisionType,
          decisionCode: decision.decisionCode,
          noteCID: decision.noteCID,
          transactionHash: decision.transactionHash
        },
        blockchain: blockchainEvents.decisions[index]
      }))
    ];

    // Sort timeline by timestamp
    timeline.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    // Calculate statistics
    const stats = {
      totalReviews: reviews.length,
      totalDecisions: decisions.length,
      currentStatus: paper.status,
      averageRating: reviews.length > 0
        ? reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.filter(r => r.rating).length
        : null,
      timeToFirstReview: reviews.length > 0
        ? Math.floor((new Date(reviews[0].submittedAt) - new Date(paper.submittedAt)) / (1000 * 60 * 60 * 24))
        : null,
      timeToDecision: decisions.length > 0
        ? Math.floor((new Date(decisions[0].decidedAt) - new Date(paper.submittedAt)) / (1000 * 60 * 60 * 24))
        : null
    };

    logger.info(`✅ Audit trail retrieved for paper ${paperId}: ${timeline.length} events`);

    res.json({
      success: true,
      paper: {
        id: paper.id,
        paperId: paper.paperId,
        title: paper.title,
        status: paper.status,
        submittedAt: paper.submittedAt
      },
      timeline,
      stats,
      blockchain: {
        submissionEvents: blockchainEvents.submissions.length,
        reviewEvents: blockchainEvents.reviews.length,
        decisionEvents: blockchainEvents.decisions.length
      }
    });
  } catch (error) {
    logger.error('❌ Fetch audit trail error:', error);
    res.status(500).json({
      error: 'Failed to fetch audit trail',
      message: error.message
    });
  }
});

/**
 * GET /api/audit/verify/:paperId
 * Verify paper authenticity on blockchain
 */
router.get('/verify/:paperId', async (req, res) => {
  try {
    const { paperId } = req.params;

    logger.info(`🔐 Verifying paper authenticity: ${paperId}`);

    // Get paper from database
    const paper = await db.Paper.findOne({
      where: { paperId: parseInt(paperId) }
    });

    if (!paper) {
      return res.status(404).json({ error: 'Paper not found in database' });
    }

    // Verify on blockchain
    const blockchainPaper = await blockchainService.getPaperDetails(parseInt(paperId));

    // Compare hashes
    const isAuthentic = blockchainPaper.paperHash === paper.paperHash &&
                        blockchainPaper.ipfsCID === paper.ipfsCID;

    const result = {
      success: true,
      paperId: parseInt(paperId),
      authentic: isAuthentic,
      verification: {
        database: {
          paperHash: paper.paperHash,
          ipfsCID: paper.ipfsCID,
          author: paper.author?.walletAddress
        },
        blockchain: {
          paperHash: blockchainPaper.paperHash,
          ipfsCID: blockchainPaper.ipfsCID,
          author: blockchainPaper.author,
          timestamp: blockchainPaper.timestamp
        },
        matches: {
          paperHash: blockchainPaper.paperHash === paper.paperHash,
          ipfsCID: blockchainPaper.ipfsCID === paper.ipfsCID
        }
      }
    };

    logger.info(`✅ Paper ${paperId} verification: ${isAuthentic ? 'AUTHENTIC' : 'NOT AUTHENTIC'}`);

    res.json(result);
  } catch (error) {
    logger.error('❌ Paper verification error:', error);
    res.status(500).json({
      error: 'Paper verification failed',
      message: error.message
    });
  }
});

/**
 * GET /api/audit/stats/overview
 * Get system-wide statistics
 */
router.get('/stats/overview', async (req, res) => {
  try {
    logger.info('📊 Fetching system overview statistics');

    const [totalPapers, totalReviews, totalDecisions, totalUsers] = await Promise.all([
      db.Paper.count(),
      db.Review.count(),
      db.Decision.count(),
      db.User.count()
    ]);

    const papersByStatus = await db.Paper.findAll({
      attributes: [
        'status',
        [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'count']
      ],
      group: ['status']
    });

    const recentActivity = await db.Paper.findAll({
      limit: 10,
      order: [['submittedAt', 'DESC']],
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
      stats: {
        totalPapers,
        totalReviews,
        totalDecisions,
        totalUsers,
        papersByStatus: papersByStatus.reduce((acc, item) => {
          acc[item.status] = parseInt(item.dataValues.count);
          return acc;
        }, {})
      },
      recentActivity
    });
  } catch (error) {
    logger.error('❌ Fetch statistics error:', error);
    res.status(500).json({
      error: 'Failed to fetch statistics',
      message: error.message
    });
  }
});

module.exports = router;
