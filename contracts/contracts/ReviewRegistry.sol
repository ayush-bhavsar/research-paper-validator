// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title ReviewRegistry
 * @dev Contract for recording peer reviews on the blockchain
 */
contract ReviewRegistry is AccessControl, Pausable {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant REVIEWER_ROLE = keccak256("REVIEWER_ROLE");

    struct Review {
        uint256 reviewId;
        uint256 paperId;
        bytes32 reviewHash;
        string ipfsCID;
        address reviewer;
        uint256 timestamp;
        bool exists;
    }

    // Counter for review IDs
    uint256 private reviewCounter;

    // Mapping from review ID to Review struct
    mapping(uint256 => Review) public reviews;

    // Mapping from paper ID to array of review IDs
    mapping(uint256 => uint256[]) public paperReviews;

    // Mapping from reviewer address to their review IDs
    mapping(address => uint256[]) public reviewerReviews;

    // Events
    event ReviewRecorded(
        uint256 indexed reviewId,
        uint256 indexed paperId,
        bytes32 indexed reviewHash,
        string ipfsCID,
        address reviewer,
        uint256 timestamp
    );

    event ReviewUpdated(
        uint256 indexed reviewId,
        string newIpfsCID,
        uint256 timestamp
    );

    /**
     * @dev Constructor to set up roles
     */
    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        reviewCounter = 1; // Start review IDs from 1
    }

    /**
     * @dev Record a new review for a paper
     * @param paperId ID of the paper being reviewed
     * @param reviewHash Hash of the review content
     * @param ipfsCID IPFS Content ID where the review is stored
     * @param reviewer Address of the reviewer
     */
    function recordReview(
        uint256 paperId,
        bytes32 reviewHash,
        string memory ipfsCID,
        address reviewer
    ) external whenNotPaused returns (uint256) {
        require(paperId > 0, "Invalid paper ID");
        require(reviewHash != bytes32(0), "Invalid review hash");
        require(bytes(ipfsCID).length > 0, "Invalid IPFS CID");
        require(reviewer != address(0), "Invalid reviewer address");

        uint256 reviewId = reviewCounter++;

        reviews[reviewId] = Review({
            reviewId: reviewId,
            paperId: paperId,
            reviewHash: reviewHash,
            ipfsCID: ipfsCID,
            reviewer: reviewer,
            timestamp: block.timestamp,
            exists: true
        });

        paperReviews[paperId].push(reviewId);
        reviewerReviews[reviewer].push(reviewId);

        // Grant reviewer role if not already granted
        if (!hasRole(REVIEWER_ROLE, reviewer)) {
            _grantRole(REVIEWER_ROLE, reviewer);
        }

        emit ReviewRecorded(
            reviewId,
            paperId,
            reviewHash,
            ipfsCID,
            reviewer,
            block.timestamp
        );

        return reviewId;
    }

    /**
     * @dev Update review IPFS CID
     * @param reviewId ID of the review to update
     * @param newIpfsCID New IPFS CID
     */
    function updateReviewCID(uint256 reviewId, string memory newIpfsCID)
        external
        whenNotPaused
    {
        require(reviews[reviewId].exists, "Review does not exist");
        require(
            reviews[reviewId].reviewer == msg.sender ||
                hasRole(ADMIN_ROLE, msg.sender),
            "Not authorized"
        );
        require(bytes(newIpfsCID).length > 0, "Invalid IPFS CID");

        reviews[reviewId].ipfsCID = newIpfsCID;

        emit ReviewUpdated(reviewId, newIpfsCID, block.timestamp);
    }

    /**
     * @dev Get review details
     * @param reviewId ID of the review
     */
    function getReview(uint256 reviewId)
        external
        view
        returns (
            uint256 paperId,
            bytes32 reviewHash,
            string memory ipfsCID,
            address reviewer,
            uint256 timestamp
        )
    {
        require(reviews[reviewId].exists, "Review does not exist");
        Review memory review = reviews[reviewId];
        return (
            review.paperId,
            review.reviewHash,
            review.ipfsCID,
            review.reviewer,
            review.timestamp
        );
    }

    /**
     * @dev Get all review IDs for a paper
     * @param paperId ID of the paper
     */
    function getPaperReviews(uint256 paperId)
        external
        view
        returns (uint256[] memory)
    {
        return paperReviews[paperId];
    }

    /**
     * @dev Get all review IDs by a reviewer
     * @param reviewer Address of the reviewer
     */
    function getReviewerReviews(address reviewer)
        external
        view
        returns (uint256[] memory)
    {
        return reviewerReviews[reviewer];
    }

    /**
     * @dev Get total number of reviews
     */
    function getTotalReviews() external view returns (uint256) {
        return reviewCounter - 1;
    }

    /**
     * @dev Grant reviewer role to an address (admin only)
     * @param reviewer Address to grant reviewer role
     */
    function addReviewer(address reviewer) external onlyRole(ADMIN_ROLE) {
        grantRole(REVIEWER_ROLE, reviewer);
    }

    /**
     * @dev Revoke reviewer role from an address (admin only)
     * @param reviewer Address to revoke reviewer role
     */
    function removeReviewer(address reviewer) external onlyRole(ADMIN_ROLE) {
        revokeRole(REVIEWER_ROLE, reviewer);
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
