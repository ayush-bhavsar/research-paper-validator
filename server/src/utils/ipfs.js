const { create } = require('ipfs-http-client');
const FormData = require('form-data');
const axios = require('axios');
const logger = require('./logger');

/**
 * IPFS client configuration
 * Supports both Infura and Pinata
 */

class IPFSService {
  constructor() {
    this.usePinata = !!process.env.PINATA_JWT;
    
    if (this.usePinata) {
      this.pinataJWT = process.env.PINATA_JWT;
      this.pinataApiKey = process.env.PINATA_API_KEY;
      this.pinataSecretKey = process.env.PINATA_SECRET_KEY;
      logger.info('📌 Using Pinata for IPFS');
    } else {
      // Use Infura
      const auth = 'Basic ' + Buffer.from(
        process.env.INFURA_PROJECT_ID + ':' + process.env.INFURA_PROJECT_SECRET
      ).toString('base64');

      this.client = create({
        host: 'ipfs.infura.io',
        port: 5001,
        protocol: 'https',
        headers: {
          authorization: auth
        }
      });
      logger.info('🌐 Using Infura for IPFS');
    }
  }

  /**
   * Upload file to IPFS using Pinata
   */
  async uploadToPinata(fileBuffer, filename, metadata = {}) {
    try {
      const formData = new FormData();
      formData.append('file', fileBuffer, filename);

      const pinataMetadata = JSON.stringify({
        name: filename,
        keyvalues: metadata
      });
      formData.append('pinataMetadata', pinataMetadata);

      const pinataOptions = JSON.stringify({
        cidVersion: 1
      });
      formData.append('pinataOptions', pinataOptions);

      const response = await axios.post(
        'https://api.pinata.cloud/pinning/pinFileToIPFS',
        formData,
        {
          maxBodyLength: Infinity,
          headers: {
            'Content-Type': `multipart/form-data; boundary=${formData._boundary}`,
            'Authorization': `Bearer ${this.pinataJWT}`
          }
        }
      );

      logger.info(`✅ File uploaded to Pinata: ${response.data.IpfsHash}`);
      return response.data.IpfsHash;
    } catch (error) {
      logger.error('❌ Pinata upload error:', error.response?.data || error.message);
      throw new Error('Failed to upload file to Pinata');
    }
  }

  /**
   * Upload file to IPFS using Infura
   */
  async uploadToInfura(fileBuffer, filename) {
    try {
      const result = await this.client.add(
        {
          path: filename,
          content: fileBuffer
        },
        {
          pin: true
        }
      );

      logger.info(`✅ File uploaded to Infura: ${result.cid.toString()}`);
      return result.cid.toString();
    } catch (error) {
      logger.error('❌ Infura upload error:', error.message);
      throw new Error('Failed to upload file to Infura');
    }
  }

  /**
   * Upload JSON data to IPFS
   */
  async uploadJSON(data, filename = 'data.json') {
    const jsonBuffer = Buffer.from(JSON.stringify(data, null, 2));
    return this.uploadFile(jsonBuffer, filename);
  }

  /**
   * Main upload method
   */
  async uploadFile(fileBuffer, filename, metadata = {}) {
    if (this.usePinata) {
      return this.uploadToPinata(fileBuffer, filename, metadata);
    } else {
      return this.uploadToInfura(fileBuffer, filename);
    }
  }

  /**
   * Get IPFS gateway URL for a CID
   */
  getGatewayUrl(cid) {
    if (this.usePinata) {
      return `https://gateway.pinata.cloud/ipfs/${cid}`;
    } else {
      return `https://ipfs.io/ipfs/${cid}`;
    }
  }

  /**
   * Retrieve content from IPFS
   */
  async getContent(cid) {
    try {
      const url = this.getGatewayUrl(cid);
      const response = await axios.get(url, { timeout: 30000 });
      return response.data;
    } catch (error) {
      logger.error(`❌ Failed to retrieve content from IPFS: ${cid}`, error.message);
      throw new Error('Failed to retrieve content from IPFS');
    }
  }
}

module.exports = new IPFSService();
