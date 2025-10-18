// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title DecisionRegistry
 * @dev Contract for recording editorial decisions on the blockchain
 */
contract DecisionRegistry is AccessControl, Pausable {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant EDITOR_ROLE = keccak256("EDITOR_ROLE");

    // Decision codes
    uint8 public constant DECISION_PENDING = 0;
    uint8 public constant DECISION_ACCEPTED = 1;
    uint8 public constant DECISION_REJECTED = 2;
    uint8 public constant DECISION_REVISION_REQUIRED = 3;

    struct Decision {
        uint256 decisionId;
        uint256 paperId;
        uint8 decisionCode;
        string noteCID; // IPFS CID for decision notes
        address editor;
        uint256 timestamp;
        bool exists;
    }

    // Counter for decision IDs
    uint256 private decisionCounter;

    // Mapping from decision ID to Decision struct
    mapping(uint256 => Decision) public decisions;

    // Mapping from paper ID to array of decision IDs (track decision history)
    mapping(uint256 => uint256[]) public paperDecisions;

    // Mapping from paper ID to latest decision code
    mapping(uint256 => uint8) public latestPaperDecision;

    // Mapping from editor address to their decision IDs
    mapping(address => uint256[]) public editorDecisions;

    // Events
    event DecisionRecorded(
        uint256 indexed decisionId,
        uint256 indexed paperId,
        uint8 indexed decisionCode,
        string noteCID,
        address editor,
        uint256 timestamp
    );

    event DecisionUpdated(
        uint256 indexed decisionId,
        uint8 newDecisionCode,
        string newNoteCID,
        uint256 timestamp
    );

    /**
     * @dev Constructor to set up roles
     */
    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        _grantRole(EDITOR_ROLE, msg.sender);
        decisionCounter = 1; // Start decision IDs from 1
    }

    /**
     * @dev Record an editorial decision for a paper
     * @param paperId ID of the paper
     * @param decisionCode Code representing the decision (0-3)
     * @param noteCID IPFS CID containing decision notes
     * @param editor Address of the editor making the decision
     */
    function recordDecision(
        uint256 paperId,
        uint8 decisionCode,
        string memory noteCID,
        address editor
    ) external whenNotPaused returns (uint256) {
        require(paperId > 0, "Invalid paper ID");
        require(decisionCode <= DECISION_REVISION_REQUIRED, "Invalid decision code");
        require(editor != address(0), "Invalid editor address");
        require(
            hasRole(EDITOR_ROLE, msg.sender) || hasRole(ADMIN_ROLE, msg.sender),
            "Not authorized to record decisions"
        );

        uint256 decisionId = decisionCounter++;

        decisions[decisionId] = Decision({
            decisionId: decisionId,
            paperId: paperId,
            decisionCode: decisionCode,
            noteCID: noteCID,
            editor: editor,
            timestamp: block.timestamp,
            exists: true
        });

        paperDecisions[paperId].push(decisionId);
        latestPaperDecision[paperId] = decisionCode;
        editorDecisions[editor].push(decisionId);

        // Grant editor role if not already granted
        if (!hasRole(EDITOR_ROLE, editor)) {
            _grantRole(EDITOR_ROLE, editor);
        }

        emit DecisionRecorded(
            decisionId,
            paperId,
            decisionCode,
            noteCID,
            editor,
            block.timestamp
        );

        return decisionId;
    }

    /**
     * @dev Update a decision (e.g., change from revision required to accepted)
     * @param decisionId ID of the decision to update
     * @param newDecisionCode New decision code
     * @param newNoteCID New IPFS CID for updated notes
     */
    function updateDecision(
        uint256 decisionId,
        uint8 newDecisionCode,
        string memory newNoteCID
    ) external whenNotPaused {
        require(decisions[decisionId].exists, "Decision does not exist");
        require(
            decisions[decisionId].editor == msg.sender ||
                hasRole(ADMIN_ROLE, msg.sender),
            "Not authorized"
        );
        require(
            newDecisionCode <= DECISION_REVISION_REQUIRED,
            "Invalid decision code"
        );

        decisions[decisionId].decisionCode = newDecisionCode;
        decisions[decisionId].noteCID = newNoteCID;

        // Update latest decision for the paper
        uint256 paperId = decisions[decisionId].paperId;
        latestPaperDecision[paperId] = newDecisionCode;

        emit DecisionUpdated(
            decisionId,
            newDecisionCode,
            newNoteCID,
            block.timestamp
        );
    }

    /**
     * @dev Get decision details
     * @param decisionId ID of the decision
     */
    function getDecision(uint256 decisionId)
        external
        view
        returns (
            uint256 paperId,
            uint8 decisionCode,
            string memory noteCID,
            address editor,
            uint256 timestamp
        )
    {
        require(decisions[decisionId].exists, "Decision does not exist");
        Decision memory decision = decisions[decisionId];
        return (
            decision.paperId,
            decision.decisionCode,
            decision.noteCID,
            decision.editor,
            decision.timestamp
        );
    }

    /**
     * @dev Get all decision IDs for a paper
     * @param paperId ID of the paper
     */
    function getPaperDecisions(uint256 paperId)
        external
        view
        returns (uint256[] memory)
    {
        return paperDecisions[paperId];
    }

    /**
     * @dev Get latest decision for a paper
     * @param paperId ID of the paper
     */
    function getLatestDecision(uint256 paperId)
        external
        view
        returns (uint8)
    {
        return latestPaperDecision[paperId];
    }

    /**
     * @dev Get all decision IDs made by an editor
     * @param editor Address of the editor
     */
    function getEditorDecisions(address editor)
        external
        view
        returns (uint256[] memory)
    {
        return editorDecisions[editor];
    }

    /**
     * @dev Get decision code description
     * @param code Decision code
     */
    function getDecisionDescription(uint8 code)
        external
        pure
        returns (string memory)
    {
        if (code == DECISION_PENDING) return "Pending";
        if (code == DECISION_ACCEPTED) return "Accepted";
        if (code == DECISION_REJECTED) return "Rejected";
        if (code == DECISION_REVISION_REQUIRED) return "Revision Required";
        return "Unknown";
    }

    /**
     * @dev Get total number of decisions
     */
    function getTotalDecisions() external view returns (uint256) {
        return decisionCounter - 1;
    }

    /**
     * @dev Grant editor role to an address (admin only)
     * @param editor Address to grant editor role
     */
    function addEditor(address editor) external onlyRole(ADMIN_ROLE) {
        grantRole(EDITOR_ROLE, editor);
    }

    /**
     * @dev Revoke editor role from an address (admin only)
     * @param editor Address to revoke editor role
     */
    function removeEditor(address editor) external onlyRole(ADMIN_ROLE) {
        revokeRole(EDITOR_ROLE, editor);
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
