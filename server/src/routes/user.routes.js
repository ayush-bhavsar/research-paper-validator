const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../models');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * POST /api/users/register
 * Register or update user profile
 */
router.post('/register',
  [
    body('walletAddress').isEthereumAddress().withMessage('Valid Ethereum address required'),
    body('email').optional().isEmail(),
    body('name').optional().isString(),
    body('role').optional().isIn(['author', 'reviewer', 'editor', 'admin']),
    body('institution').optional().isString()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { walletAddress, email, name, role, institution } = req.body;

      logger.info(`👤 Registering user: ${walletAddress}`);

      // Find or create user
      let [user, created] = await db.User.findOrCreate({
        where: { walletAddress },
        defaults: {
          email,
          name,
          role: role || 'author',
          institution,
          verified: false
        }
      });

      // Update if user exists
      if (!created) {
        await user.update({
          ...(email && { email }),
          ...(name && { name }),
          ...(role && { role }),
          ...(institution && { institution }),
          lastLogin: new Date()
        });
      }

      logger.info(`✅ User ${created ? 'created' : 'updated'}: ${walletAddress}`);

      res.status(created ? 201 : 200).json({
        success: true,
        message: created ? 'User registered successfully' : 'User profile updated',
        user: {
          id: user.id,
          walletAddress: user.walletAddress,
          email: user.email,
          name: user.name,
          role: user.role,
          institution: user.institution,
          verified: user.verified
        }
      });
    } catch (error) {
      logger.error('❌ User registration error:', error);
      res.status(500).json({
        error: 'User registration failed',
        message: error.message
      });
    }
  }
);

/**
 * GET /api/users/:walletAddress
 * Get user profile by wallet address
 */
router.get('/:walletAddress', async (req, res) => {
  try {
    const { walletAddress } = req.params;

    logger.info(`📖 Fetching user profile: ${walletAddress}`);

    const user = await db.User.findOne({
      where: { walletAddress },
      attributes: { exclude: ['createdAt', 'updatedAt'] }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get user statistics
    const [paperCount, reviewCount, decisionCount] = await Promise.all([
      db.Paper.count({ where: { authorId: user.id } }),
      db.Review.count({ where: { reviewerId: user.id } }),
      db.Decision.count({ where: { editorId: user.id } })
    ]);

    res.json({
      success: true,
      user: {
        ...user.toJSON(),
        stats: {
          papersSubmitted: paperCount,
          reviewsCompleted: reviewCount,
          decisionsMade: decisionCount
        }
      }
    });
  } catch (error) {
    logger.error('❌ Fetch user error:', error);
    res.status(500).json({
      error: 'Failed to fetch user',
      message: error.message
    });
  }
});

/**
 * PUT /api/users/:walletAddress
 * Update user profile
 */
router.put('/:walletAddress',
  [
    body('email').optional().isEmail(),
    body('name').optional().isString(),
    body('institution').optional().isString()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { walletAddress } = req.params;
      const { email, name, institution } = req.body;

      logger.info(`✏️  Updating user profile: ${walletAddress}`);

      const user = await db.User.findOne({ where: { walletAddress } });
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      await user.update({
        ...(email && { email }),
        ...(name && { name }),
        ...(institution && { institution })
      });

      logger.info(`✅ User profile updated: ${walletAddress}`);

      res.json({
        success: true,
        message: 'User profile updated successfully',
        user: {
          id: user.id,
          walletAddress: user.walletAddress,
          email: user.email,
          name: user.name,
          role: user.role,
          institution: user.institution
        }
      });
    } catch (error) {
      logger.error('❌ Update user error:', error);
      res.status(500).json({
        error: 'Failed to update user',
        message: error.message
      });
    }
  }
);

/**
 * GET /api/users
 * Get all users (with pagination)
 */
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, role } = req.query;

    logger.info(`📚 Fetching users - Page: ${page}, Limit: ${limit}, Role: ${role || 'all'}`);

    const where = role ? { role } : {};

    const { count, rows: users } = await db.User.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
      attributes: { exclude: ['createdAt', 'updatedAt'] },
      order: [['lastLogin', 'DESC']]
    });

    res.json({
      success: true,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(count / parseInt(limit))
      },
      users
    });
  } catch (error) {
    logger.error('❌ Fetch users error:', error);
    res.status(500).json({
      error: 'Failed to fetch users',
      message: error.message
    });
  }
});

module.exports = router;
