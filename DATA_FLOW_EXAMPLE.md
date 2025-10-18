# 📊 Sample Data Flow Example

This document demonstrates the complete workflow of the Research Tracker system.

## Scenario: Dr. Alice submits a paper "Blockchain in Healthcare"

### Step 1: Paper Submission (Author)

**Actor**: Dr. Alice (Author)  
**Wallet**: 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb1

#### Frontend Actions:
1. Dr. Alice connects her MetaMask wallet
2. Navigates to "Submit Paper"
3. Fills the form:
   - Title: "Blockchain Applications in Healthcare Data Management"
   - Abstract: "This paper explores..."
   - Keywords: ["blockchain", "healthcare", "privacy"]
   - Uploads: research-paper.pdf (2.5 MB)
4. Clicks "Submit Paper"

#### Backend Process:
```javascript
// 1. Upload PDF to IPFS
POST /api/upload
{
  file: <binary data>,
  metadata: {
    title: "Blockchain Applications in Healthcare...",
    author: "0x742d35...",
    timestamp: 1703025600000
  }
}

Response:
{
  success: true,
  cid: "QmX7eV9M2JK4fN8pQ3rT5hG6wY1zU9sD4cB3aE8vF2nH7j",
  gatewayUrl: "https://gateway.pinata.cloud/ipfs/Qm..."
}

// 2. Generate paper hash
paperHash = keccak256(<file content>)
// Result: 0x8f4d...a3c2

// 3. Submit to blockchain
Smart Contract Call: SubmissionRegistry.submitPaper()
Parameters:
  - paperHash: 0x8f4d...a3c2
  - ipfsCID: QmX7eV9M2...
  - author: 0x742d35...

Blockchain Event Emitted:
PaperSubmitted(
  paperId: 1,
  paperHash: 0x8f4d...a3c2,
  ipfsCID: "QmX7eV9M2...",
  author: 0x742d35...,
  timestamp: 1703025600
)

Transaction Hash: 0x9c2f...b7d4

// 4. Store metadata in PostgreSQL
INSERT INTO papers (
  paper_id, title, abstract, keywords,
  paper_hash, ipfs_cid, author_id,
  transaction_hash, status
) VALUES (
  1,
  "Blockchain Applications in Healthcare...",
  "This paper explores...",
  ["blockchain", "healthcare", "privacy"],
  "0x8f4d...a3c2",
  "QmX7eV9M2...",
  <alice_user_id>,
  "0x9c2f...b7d4",
  "submitted"
)
```

#### Result:
- Paper ID: **#1**
- Status: **Submitted**
- Transaction: [View on PolygonScan](https://mumbai.polygonscan.com/tx/0x9c2f...)
- IPFS: [View Document](https://gateway.pinata.cloud/ipfs/QmX7eV9M2...)

---

### Step 2: Peer Review (Reviewer)

**Actor**: Dr. Bob (Reviewer)  
**Wallet**: 0x8a91B0Ee9D3a2F4b7C5e8D9B2A1C3F6E7D8B9A0C

#### Frontend Actions:
1. Dr. Bob logs in and navigates to "Reviewer Dashboard"
2. Sees Paper #1 assigned to him
3. Downloads paper from IPFS
4. Completes review form:
   - Rating: 4/5
   - Recommendation: "Minor Revision"
   - Comments: "Strong methodology, needs clarity in section 3..."
   - Uploads: review-paper-1.pdf
5. Clicks "Submit Review"

#### Backend Process:
```javascript
// 1. Upload review to IPFS
POST /api/upload
{
  file: <review PDF>,
  metadata: {
    paperId: 1,
    reviewer: "0x8a91B0...",
    rating: 4
  }
}

Response:
{
  success: true,
  cid: "QmR9pL3mK7nV8tY2wX5zQ4hJ6sP1dF3gH8cA9bE2vR7mN",
  gatewayUrl: "https://gateway.pinata.cloud/ipfs/Qm..."
}

// 2. Generate review hash
reviewHash = keccak256(<review content>)
// Result: 0x3a7b...f1e8

// 3. Record review on blockchain
Smart Contract Call: ReviewRegistry.recordReview()
Parameters:
  - paperId: 1
  - reviewHash: 0x3a7b...f1e8
  - ipfsCID: QmR9pL3mK...
  - reviewer: 0x8a91B0...

Blockchain Event Emitted:
ReviewRecorded(
  reviewId: 1,
  paperId: 1,
  reviewHash: 0x3a7b...f1e8,
  ipfsCID: "QmR9pL3mK...",
  reviewer: 0x8a91B0...,
  timestamp: 1703112000
)

Transaction Hash: 0x4e8a...c3d9

// 4. Store in database
INSERT INTO reviews (
  review_id, paper_id, reviewer_id,
  review_hash, ipfs_cid, rating,
  recommendation, comments,
  transaction_hash
) VALUES (
  1, <paper_db_id>, <bob_user_id>,
  "0x3a7b...f1e8",
  "QmR9pL3mK...",
  4,
  "minor_revision",
  "Strong methodology...",
  "0x4e8a...c3d9"
)

// 5. Update paper status
UPDATE papers
SET status = 'under_review'
WHERE paper_id = 1
```

#### Result:
- Review ID: **#1**
- Paper #1 Status: **Under Review**
- Rating: **4/5**
- Recommendation: **Minor Revision**
- Transaction: [View on PolygonScan](https://mumbai.polygonscan.com/tx/0x4e8a...)

---

### Step 3: Second Review (Another Reviewer)

**Actor**: Dr. Carol (Reviewer)  
**Wallet**: 0x5F2e8C7B4A9D6E3F1A2B5C8D9E7F4A6B3C8D1E2F

Similar process as Step 2:
- Review ID: **#2**
- Rating: **5/5**
- Recommendation: **Accept**
- Transaction Hash: 0x7b3f...a5c8
- IPFS CID: QmP4kN8...

---

### Step 4: Editorial Decision (Editor)

**Actor**: Dr. Dave (Editor)  
**Wallet**: 0x9E8F7D6C5B4A3E2D1C0B9A8F7E6D5C4B3A2E1D0C

#### Frontend Actions:
1. Dr. Dave logs in to "Editor Dashboard"
2. Views Paper #1 with 2 reviews
3. Reviews all feedback:
   - Review #1: 4/5 (Minor Revision)
   - Review #2: 5/5 (Accept)
4. Makes decision: "Accepted"
5. Writes decision notes
6. Clicks "Record Decision"

#### Backend Process:
```javascript
// 1. Upload decision notes to IPFS (optional)
POST /api/upload/json
{
  data: {
    decision: "accepted",
    notes: "Paper accepted after careful review...",
    reviewers: [2],
    finalDecision: "accepted"
  }
}

Response:
{
  cid: "QmD3cI2sI8oN7pQ5rT8hU9jV6wX1yZ2aB4cC3dE5fF8gG"
}

// 2. Record decision on blockchain
Smart Contract Call: DecisionRegistry.recordDecision()
Parameters:
  - paperId: 1
  - decisionCode: 1 (ACCEPTED)
  - noteCID: QmD3cI2sI...
  - editor: 0x9E8F7D...

Blockchain Event Emitted:
DecisionRecorded(
  decisionId: 1,
  paperId: 1,
  decisionCode: 1,
  noteCID: "QmD3cI2sI...",
  editor: 0x9E8F7D...,
  timestamp: 1703198400
)

Transaction Hash: 0x2c5d...e9f3

// 3. Store in database
INSERT INTO decisions (
  decision_id, paper_id, editor_id,
  decision_code, decision_type,
  note_cid, notes, transaction_hash
) VALUES (
  1, <paper_db_id>, <dave_user_id>,
  1, "accepted",
  "QmD3cI2sI...",
  "Paper accepted...",
  "0x2c5d...e9f3"
)

// 4. Update paper final status
UPDATE papers
SET status = 'accepted'
WHERE paper_id = 1
```

#### Result:
- Decision ID: **#1**
- Final Decision: **ACCEPTED**
- Paper #1 Status: **Accepted**
- Transaction: [View on PolygonScan](https://mumbai.polygonscan.com/tx/0x2c5d...)

---

### Step 5: Public Verification

**Actor**: Anyone (Public User)  
**No wallet required**

#### Frontend Actions:
1. User visits website
2. Navigates to "Audit Trail" or enters Paper ID: #1
3. Views complete history

#### Backend Process:
```javascript
GET /api/audit/1

Response:
{
  success: true,
  paper: {
    id: 1,
    paperId: 1,
    title: "Blockchain Applications in Healthcare...",
    status: "accepted"
  },
  timeline: [
    {
      type: "submission",
      timestamp: "2023-12-20T00:00:00Z",
      data: {
        paperId: 1,
        author: {
          walletAddress: "0x742d35...",
          name: "Dr. Alice"
        },
        ipfsCID: "QmX7eV9M2...",
        paperHash: "0x8f4d...a3c2",
        transactionHash: "0x9c2f...b7d4"
      },
      blockchain: { /* on-chain data */ }
    },
    {
      type: "review",
      timestamp: "2023-12-21T00:00:00Z",
      data: {
        reviewId: 1,
        reviewer: {
          walletAddress: "0x8a91B0...",
          name: "Dr. Bob"
        },
        rating: 4,
        recommendation: "minor_revision",
        transactionHash: "0x4e8a...c3d9"
      }
    },
    {
      type: "review",
      timestamp: "2023-12-21T12:00:00Z",
      data: {
        reviewId: 2,
        reviewer: {
          walletAddress: "0x5F2e8C...",
          name: "Dr. Carol"
        },
        rating: 5,
        recommendation: "accept",
        transactionHash: "0x7b3f...a5c8"
      }
    },
    {
      type: "decision",
      timestamp: "2023-12-22T00:00:00Z",
      data: {
        decisionId: 1,
        editor: {
          walletAddress: "0x9E8F7D...",
          name: "Dr. Dave"
        },
        decisionType: "accepted",
        transactionHash: "0x2c5d...e9f3"
      }
    }
  ],
  stats: {
    totalReviews: 2,
    totalDecisions: 1,
    averageRating: 4.5,
    timeToFirstReview: 1, // days
    timeToDecision: 2 // days
  },
  blockchain: {
    submissionEvents: 1,
    reviewEvents: 2,
    decisionEvents: 1
  }
}
```

#### Verification Steps:
```javascript
// User can verify paper authenticity
GET /api/audit/verify/1

Response:
{
  success: true,
  paperId: 1,
  authentic: true,
  verification: {
    database: {
      paperHash: "0x8f4d...a3c2",
      ipfsCID: "QmX7eV9M2...",
      author: "0x742d35..."
    },
    blockchain: {
      paperHash: "0x8f4d...a3c2",
      ipfsCID: "QmX7eV9M2...",
      author: "0x742d35...",
      timestamp: 1703025600
    },
    matches: {
      paperHash: true,
      ipfsCID: true
    }
  }
}
```

---

## Complete Audit Trail Visualization

```
📄 Paper #1: "Blockchain Applications in Healthcare..."
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

┌─ Dec 20, 2023 00:00 ────────────────────────────┐
│ 📝 PAPER SUBMITTED                              │
│ Author: Dr. Alice (0x742d35...)                 │
│ IPFS: QmX7eV9M2...                              │
│ Hash: 0x8f4d...a3c2                             │
│ Tx: 0x9c2f...b7d4                               │
│ Status: Submitted ✅                             │
└──────────────────────────────────────────────────┘
                    │
                    ▼
┌─ Dec 21, 2023 00:00 ────────────────────────────┐
│ 👤 REVIEW #1 ADDED                              │
│ Reviewer: Dr. Bob (0x8a91B0...)                 │
│ Rating: 4/5 ⭐⭐⭐⭐                              │
│ Recommendation: Minor Revision                   │
│ IPFS: QmR9pL3mK...                              │
│ Tx: 0x4e8a...c3d9                               │
│ Status: Under Review 🔄                          │
└──────────────────────────────────────────────────┘
                    │
                    ▼
┌─ Dec 21, 2023 12:00 ────────────────────────────┐
│ 👤 REVIEW #2 ADDED                              │
│ Reviewer: Dr. Carol (0x5F2e8C...)               │
│ Rating: 5/5 ⭐⭐⭐⭐⭐                            │
│ Recommendation: Accept                           │
│ IPFS: QmP4kN8...                                │
│ Tx: 0x7b3f...a5c8                               │
│ Status: Under Review 🔄                          │
└──────────────────────────────────────────────────┘
                    │
                    ▼
┌─ Dec 22, 2023 00:00 ────────────────────────────┐
│ ⚖️  EDITORIAL DECISION                           │
│ Editor: Dr. Dave (0x9E8F7D...)                  │
│ Decision: ACCEPTED ✅                            │
│ Note CID: QmD3cI2sI...                          │
│ Tx: 0x2c5d...e9f3                               │
│ Status: Accepted 🎉                              │
└──────────────────────────────────────────────────┘
```

---

## Database State After Completion

### users table:
| id | wallet_address | name      | role     |
|----|---------------|-----------|----------|
| 1  | 0x742d35...   | Dr. Alice | author   |
| 2  | 0x8a91B0...   | Dr. Bob   | reviewer |
| 3  | 0x5F2e8C...   | Dr. Carol | reviewer |
| 4  | 0x9E8F7D...   | Dr. Dave  | editor   |

### papers table:
| paper_id | title                  | status   | author_id | ipfs_cid     | paper_hash   |
|----------|------------------------|----------|-----------|--------------|--------------|
| 1        | Blockchain in Healthcare... | accepted | 1         | QmX7eV9M2... | 0x8f4d...a3c2 |

### reviews table:
| review_id | paper_id | reviewer_id | rating | recommendation |
|-----------|----------|-------------|--------|----------------|
| 1         | 1        | 2           | 4      | minor_revision |
| 2         | 1        | 3           | 5      | accept         |

### decisions table:
| decision_id | paper_id | editor_id | decision_type | decision_code |
|-------------|----------|-----------|---------------|---------------|
| 1           | 1        | 4         | accepted      | 1             |

---

## Blockchain State

### SubmissionRegistry Contract:
- Total Papers: 1
- Paper #1: Hash=0x8f4d..., CID=QmX7eV9M2..., Author=0x742d35...

### ReviewRegistry Contract:
- Total Reviews: 2
- Review #1: PaperID=1, Hash=0x3a7b..., Reviewer=0x8a91B0...
- Review #2: PaperID=1, Hash=0x6c8d..., Reviewer=0x5F2e8C...

### DecisionRegistry Contract:
- Total Decisions: 1
- Decision #1: PaperID=1, Code=1 (ACCEPTED), Editor=0x9E8F7D...

---

## Summary

✅ **Total Time**: 2 days from submission to decision  
✅ **Blockchain Transactions**: 4 (1 submission + 2 reviews + 1 decision)  
✅ **IPFS Files**: 4 (1 paper + 2 reviews + 1 decision note)  
✅ **Average Rating**: 4.5/5  
✅ **Final Status**: ACCEPTED  
✅ **All data is immutable and publicly verifiable on the blockchain**
