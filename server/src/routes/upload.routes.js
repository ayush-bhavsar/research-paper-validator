const express = require('express');
const multer = require('multer');
const { body, validationResult } = require('express-validator');
const ipfsService = require('../utils/ipfs');
const logger = require('../utils/logger');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept PDF files only for papers
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  }
});

/**
 * POST /api/upload
 * Upload file to IPFS and return CID
 */
router.post('/',
  upload.single('file'),
  [
    body('metadata').optional().isJSON()
  ],
  async (req, res) => {
    try {
      // Validate request
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      logger.info(`📤 Uploading file: ${req.file.originalname} (${req.file.size} bytes)`);

      // Parse metadata if provided
      const metadata = req.body.metadata ? JSON.parse(req.body.metadata) : {};

      // Upload to IPFS
      const cid = await ipfsService.uploadFile(
        req.file.buffer,
        req.file.originalname,
        metadata
      );

      const gatewayUrl = ipfsService.getGatewayUrl(cid);

      logger.info(`✅ File uploaded successfully: ${cid}`);

      res.json({
        success: true,
        cid,
        gatewayUrl,
        filename: req.file.originalname,
        size: req.file.size
      });
    } catch (error) {
      logger.error('❌ File upload error:', error);
      res.status(500).json({
        error: 'File upload failed',
        message: error.message
      });
    }
  }
);

/**
 * POST /api/upload/json
 * Upload JSON data to IPFS
 */
router.post('/json',
  [
    body('data').notEmpty().withMessage('Data is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { data } = req.body;

      logger.info('📤 Uploading JSON data to IPFS');

      const cid = await ipfsService.uploadJSON(data);
      const gatewayUrl = ipfsService.getGatewayUrl(cid);

      logger.info(`✅ JSON uploaded successfully: ${cid}`);

      res.json({
        success: true,
        cid,
        gatewayUrl
      });
    } catch (error) {
      logger.error('❌ JSON upload error:', error);
      res.status(500).json({
        error: 'JSON upload failed',
        message: error.message
      });
    }
  }
);

/**
 * GET /api/upload/:cid
 * Retrieve content from IPFS by CID
 */
router.get('/:cid', async (req, res) => {
  try {
    const { cid } = req.params;

    logger.info(`📥 Retrieving content from IPFS: ${cid}`);

    const content = await ipfsService.getContent(cid);

    res.json({
      success: true,
      cid,
      content
    });
  } catch (error) {
    logger.error('❌ Content retrieval error:', error);
    res.status(500).json({
      error: 'Failed to retrieve content',
      message: error.message
    });
  }
});

module.exports = router;
