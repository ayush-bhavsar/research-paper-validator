# Complete Setup Guide

## Prerequisites

- Node.js v16+
- PostgreSQL 12+
- MetaMask wallet
- Polygon Mumbai testnet MATIC tokens (get from https://faucet.polygon.technology/)

## Step 1: Smart Contracts Deployment

```bash
cd contracts
npm install
cp .env.example .env
# Edit .env with your PRIVATE_KEY and MUMBAI_RPC_URL
npx hardhat compile
npx hardhat test
npx hardhat run scripts/deploy.js --network mumbai
```

Save the deployed contract addresses from the output.

## Step 2: Backend Setup

```bash
cd ../server
npm install
cp .env.example .env
# Edit .env with:
# - Database credentials
# - Contract addresses from Step 1
# - IPFS credentials (Pinata or Infura)
# - JWT secret

# Create PostgreSQL database
createdb research_tracker

# Start server
npm run dev
```

Server will run on http://localhost:5000

## Step 3: Frontend Setup

```bash
cd ../client
npm install
cp .env.example .env
# Edit .env with:
# - API URL (http://localhost:5000/api)
# - Contract addresses from Step 1
# - Chain ID (80001 for Mumbai)

npm start
```

Frontend will run on http://localhost:3000

## Step 4: Configure MetaMask

1. Add Mumbai Testnet to MetaMask:
   - Network Name: Mumbai Testnet
   - RPC URL: https://rpc-mumbai.maticvigil.com/
   - Chain ID: 80001
   - Currency Symbol: MATIC
   - Block Explorer: https://mumbai.polygonscan.com/

2. Get testnet MATIC from https://faucet.polygon.technology/

## Step 5: Test the Application

1. Open http://localhost:3000
2. Connect your MetaMask wallet
3. Submit a test paper
4. View the audit trail
5. Check the transaction on PolygonScan

## Production Deployment

### Backend (Docker)
```bash
cd server
docker build -t research-tracker-api .
docker run -p 5000:5000 --env-file .env research-tracker-api
```

### Frontend (Vercel)
```bash
cd client
npm run build
# Deploy to Vercel or Netlify
```

### Smart Contracts (Mainnet)
Update hardhat.config.js with Polygon mainnet configuration and deploy.

## Troubleshooting

- **Contract deployment fails**: Ensure you have enough MATIC in your wallet
- **Database connection error**: Check PostgreSQL is running and credentials are correct
- **IPFS upload fails**: Verify Pinata/Infura API keys
- **MetaMask not connecting**: Check you're on Mumbai testnet

## API Endpoints

- `POST /api/upload` - Upload file to IPFS
- `POST /api/submit` - Submit paper
- `POST /api/review` - Submit review
- `POST /api/decision` - Record decision
- `GET /api/audit/:paperId` - Get audit trail

## Environment Variables Reference

### Contracts
- `MUMBAI_RPC_URL` - Polygon Mumbai RPC endpoint
- `PRIVATE_KEY` - Deployer wallet private key
- `POLYGONSCAN_API_KEY` - For contract verification

### Server
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` - PostgreSQL config
- `PINATA_JWT` / `INFURA_PROJECT_ID` - IPFS provider credentials
- `SUBMISSION_CONTRACT_ADDRESS`, `REVIEW_CONTRACT_ADDRESS`, `DECISION_CONTRACT_ADDRESS` - Deployed contract addresses
- `JWT_SECRET` - Authentication secret

### Client
- `REACT_APP_API_URL` - Backend API URL
- `REACT_APP_SUBMISSION_CONTRACT_ADDRESS`, etc. - Contract addresses
- `REACT_APP_CHAIN_ID` - Network chain ID (80001)

## Support

For issues or questions, please refer to the README.md file or create an issue in the repository.
