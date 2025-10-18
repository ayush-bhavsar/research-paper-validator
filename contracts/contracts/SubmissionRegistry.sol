// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title SubmissionRegistry
 * @dev Contract for registering academic paper submissions on the blockchain
 */
contract SubmissionRegistry is AccessControl, Pausable {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant AUTHOR_ROLE = keccak256("AUTHOR_ROLE");

    struct Paper {
        uint256 paperId;
        bytes32 paperHash;
        string ipfsCID;
        address author;
        uint256 timestamp;
        bool exists;
    }

    // Counter for paper IDs
    uint256 private paperCounter;

    // Mapping from paper ID to Paper struct
    mapping(uint256 => Paper) public papers;

    // Mapping from author address to their paper IDs
    mapping(address => uint256[]) public authorPapers;

    // Mapping from paper hash to paper ID (prevent duplicates)
    mapping(bytes32 => uint256) public hashToPaperId;

    // Events
    event PaperSubmitted(
        uint256 indexed paperId,
        bytes32 indexed paperHash,
        string ipfsCID,
        address indexed author,
        uint256 timestamp
    );

    event PaperUpdated(
        uint256 indexed paperId,
        string newIpfsCID,
        uint256 timestamp
    );

    /**
     * @dev Constructor to set up roles
     */
    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        paperCounter = 1; // Start paper IDs from 1
    }

    /**
     * @dev Submit a new research paper
     * @param paperHash Hash of the paper content
     * @param ipfsCID IPFS Content ID where the paper is stored
     * @param author Address of the paper author
     */
    function submitPaper(
        bytes32 paperHash,
        string memory ipfsCID,
        address author
    ) external whenNotPaused returns (uint256) {
        require(paperHash != bytes32(0), "Invalid paper hash");
        require(bytes(ipfsCID).length > 0, "Invalid IPFS CID");
        require(author != address(0), "Invalid author address");
        require(hashToPaperId[paperHash] == 0, "Paper already submitted");

        uint256 paperId = paperCounter++;

        papers[paperId] = Paper({
            paperId: paperId,
            paperHash: paperHash,
            ipfsCID: ipfsCID,
            author: author,
            timestamp: block.timestamp,
            exists: true
        });

        authorPapers[author].push(paperId);
        hashToPaperId[paperHash] = paperId;

        // Grant author role if not already granted
        if (!hasRole(AUTHOR_ROLE, author)) {
            _grantRole(AUTHOR_ROLE, author);
        }

        emit PaperSubmitted(paperId, paperHash, ipfsCID, author, block.timestamp);

        return paperId;
    }

    /**
     * @dev Update paper IPFS CID (e.g., for revisions)
     * @param paperId ID of the paper to update
     * @param newIpfsCID New IPFS CID
     */
    function updatePaperCID(uint256 paperId, string memory newIpfsCID)
        external
        whenNotPaused
    {
        require(papers[paperId].exists, "Paper does not exist");
        require(
            papers[paperId].author == msg.sender || hasRole(ADMIN_ROLE, msg.sender),
            "Not authorized"
        );
        require(bytes(newIpfsCID).length > 0, "Invalid IPFS CID");

        papers[paperId].ipfsCID = newIpfsCID;

        emit PaperUpdated(paperId, newIpfsCID, block.timestamp);
    }

    /**
     * @dev Get paper details
     * @param paperId ID of the paper
     */
    function getPaper(uint256 paperId)
        external
        view
        returns (
            bytes32 paperHash,
            string memory ipfsCID,
            address author,
            uint256 timestamp
        )
    {
        require(papers[paperId].exists, "Paper does not exist");
        Paper memory paper = papers[paperId];
        return (paper.paperHash, paper.ipfsCID, paper.author, paper.timestamp);
    }

    /**
     * @dev Get all paper IDs submitted by an author
     * @param author Address of the author
     */
    function getAuthorPapers(address author)
        external
        view
        returns (uint256[] memory)
    {
        return authorPapers[author];
    }

    /**
     * @dev Verify if a paper hash exists
     * @param paperHash Hash to verify
     */
    function verifyPaperHash(bytes32 paperHash)
        external
        view
        returns (bool exists, uint256 paperId)
    {
        paperId = hashToPaperId[paperHash];
        exists = paperId != 0;
    }

    /**
     * @dev Get total number of papers submitted
     */
    function getTotalPapers() external view returns (uint256) {
        return paperCounter - 1;
    }

    /**
     * @dev Pause the contract (admin only)
     */
    function pause() external onlyRole(ADMIN_ROLE) {
        _pause();
    }

    /**
     * @dev Unpause the contract (admin only)
     */
    function unpause() external onlyRole(ADMIN_ROLE) {
        _unpause();
    }
}
