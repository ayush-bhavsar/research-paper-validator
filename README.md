# Blockchain-Based Academic Research Publication Tracker

A decentralized application (DApp) for tracking academic research paper submissions, reviews, and publication decisions using blockchain technology.

## 🏗️ Architecture

- **Frontend**: React.js + Tailwind CSS + ethers.js
- **Backend**: Node.js + Express + PostgreSQL
- **Blockchain**: Solidity smart contracts on Polygon Mumbai Testnet
- **Storage**: IPFS (Pinata/Infura)

## 📁 Project Structure

```
/client       → React frontend
/server       → Node.js backend
/contracts    → Solidity smart contracts
```

## 🚀 Quick Start

### Prerequisites

- Node.js v16+
- PostgreSQL
- MetaMask wallet
- Polygon Mumbai testnet MATIC tokens

### 1. Smart Contracts Setup

```bash
cd contracts
npm install
npx hardhat compile
npx hardhat test
npx hardhat run scripts/deploy.js --network mumbai
```

### 2. Backend Setup

```bash
cd server
npm install
cp .env.example .env
# Edit .env with your configuration
npm run dev
```

### 3. Frontend Setup

```bash
cd client
npm install
cp .env.example .env
# Edit .env with your configuration
npm start
```

## 📊 Data Flow

1. **Author submits paper** → Upload PDF to IPFS → Store CID + hash on blockchain → Record metadata in DB
2. **Reviewer uploads review** → Upload to IPFS → Record review hash on-chain → Link to paper
3. **Editor makes decision** → Record decision on blockchain → Update DB status
4. **Public verification** → Query blockchain events → Verify document authenticity

## 🔑 Key Features

- MetaMask/Web3Modal wallet integration
- IPFS decentralized storage
- On-chain immutable records
- Role-based access control
- Complete audit trail
- Document authenticity verification

## 📝 Smart Contracts

- **SubmissionRegistry**: Records paper submissions
- **ReviewRegistry**: Stores review information
- **DecisionRegistry**: Tracks editorial decisions

## 🔒 Security

- Wallet signature verification
- Access control via OpenZeppelin
- Hash-based document verification
- Encrypted file storage (optional)

## 🧪 Testing

```bash
# Smart contracts
cd contracts && npx hardhat test

# Backend
cd server && npm test

# Frontend
cd client && npm test
```

## 📦 Deployment

- Frontend: Vercel/Netlify
- Backend: Docker + Cloud provider
- Contracts: Polygon Mumbai Testnet

## 📄 License

MIT
