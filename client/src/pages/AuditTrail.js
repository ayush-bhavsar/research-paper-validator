import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getAuditTrail } from '../services/api';
import toast from 'react-hot-toast';
import { FaCheckCircle, FaFileAlt, FaUserCheck, FaGavel, FaExternalLinkAlt } from 'react-icons/fa';
import { format } from 'date-fns';

const AuditTrail = () => {
  const { paperId } = useParams();
  const [auditData, setAuditData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAuditTrail();
  }, [paperId]);

  const loadAuditTrail = async () => {
    try {
      setLoading(true);
      const response = await getAuditTrail(paperId);
      setAuditData(response);
    } catch (error) {
      console.error('Error loading audit trail:', error);
      toast.error('Failed to load audit trail');
    } finally {
      setLoading(false);
    }
  };

  const getEventIcon = (type) => {
    switch (type) {
      case 'submission':
        return <FaFileAlt className="text-primary-500" />;
      case 'review':
        return <FaUserCheck className="text-green-500" />;
      case 'decision':
        return <FaGavel className="text-purple-500" />;
      default:
        return <FaCheckCircle className="text-gray-500" />;
    }
  };

  const getEventTitle = (event) => {
    switch (event.type) {
      case 'submission':
        return 'Paper Submitted';
      case 'review':
        return 'Review Added';
      case 'decision':
        return `Decision: ${event.data.decisionType}`;
      default:
        return 'Event';
    }
  };

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex justify-center items-center py-12">
          <div className="spinner border-primary-600"></div>
          <span className="ml-3 text-gray-600">Loading audit trail...</span>
        </div>
      </div>
    );
  }

  if (!auditData) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="card text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Paper Not Found</h2>
          <p className="text-gray-600">The requested paper audit trail could not be found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="mb-8">
        <Link to="/author" className="text-primary-600 hover:text-primary-700 mb-4 inline-block">
          ← Back to Dashboard
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">Audit Trail</h1>
        <p className="text-gray-600 mt-2">
          Complete blockchain history for Paper #{paperId}
        </p>
      </div>

      {/* Paper Info */}
      <div className="card mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">{auditData.paper.title}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-sm text-gray-500">Paper ID</p>
            <p className="font-semibold">#{auditData.paper.paperId}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Current Status</p>
            <span className={`badge badge-${auditData.paper.status}`}>
              {auditData.paper.status.replace('_', ' ').toUpperCase()}
            </span>
          </div>
          <div>
            <p className="text-sm text-gray-500">Submitted</p>
            <p className="font-semibold">
              {format(new Date(auditData.paper.submittedAt), 'MMM dd, yyyy HH:mm')}
            </p>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="card">
          <p className="text-sm text-gray-500 mb-1">Total Events</p>
          <p className="text-3xl font-bold text-primary-600">{auditData.timeline.length}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500 mb-1">Reviews</p>
          <p className="text-3xl font-bold text-green-600">{auditData.stats.totalReviews}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500 mb-1">Decisions</p>
          <p className="text-3xl font-bold text-purple-600">{auditData.stats.totalDecisions}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500 mb-1">Avg Rating</p>
          <p className="text-3xl font-bold text-yellow-600">
            {auditData.stats.averageRating ? auditData.stats.averageRating.toFixed(1) : 'N/A'}
          </p>
        </div>
      </div>

      {/* Timeline */}
      <div className="card">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Blockchain Event Timeline</h2>
        
        <div className="relative">
          {/* Timeline line */}
          <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gray-200"></div>

          {/* Events */}
          <div className="space-y-8">
            {auditData.timeline.map((event, index) => (
              <div key={index} className="relative pl-16">
                {/* Icon */}
                <div className="absolute left-0 w-16 h-16 flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-white border-4 border-gray-200 flex items-center justify-center text-xl shadow-md">
                    {getEventIcon(event.type)}
                  </div>
                </div>

                {/* Content */}
                <div className="bg-gray-50 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-3">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {getEventTitle(event)}
                    </h3>
                    <span className="text-sm text-gray-500">
                      {format(new Date(event.timestamp), 'MMM dd, yyyy HH:mm:ss')}
                    </span>
                  </div>

                  {/* Event Details */}
                  <div className="space-y-2 text-sm">
                    {event.type === 'submission' && (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-gray-600">Author:</span>
                          <span className="hash-display">
                            {formatAddress(event.data.author.walletAddress)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-gray-600">IPFS CID:</span>
                          <a
                            href={`${process.env.REACT_APP_IPFS_GATEWAY}${event.data.ipfsCID}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hash-display hover:bg-gray-200 transition-colors flex items-center gap-1"
                          >
                            {event.data.ipfsCID.substring(0, 20)}...
                            <FaExternalLinkAlt className="text-xs" />
                          </a>
                        </div>
                      </>
                    )}

                    {event.type === 'review' && (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-gray-600">Reviewer:</span>
                          <span className="hash-display">
                            {formatAddress(event.data.reviewer.walletAddress)}
                          </span>
                        </div>
                        {event.data.rating && (
                          <div className="flex items-center justify-between">
                            <span className="text-gray-600">Rating:</span>
                            <span className="font-semibold">{event.data.rating}/5</span>
                          </div>
                        )}
                        {event.data.recommendation && (
                          <div className="flex items-center justify-between">
                            <span className="text-gray-600">Recommendation:</span>
                            <span className="badge badge-under-review">
                              {event.data.recommendation.replace('_', ' ')}
                            </span>
                          </div>
                        )}
                      </>
                    )}

                    {event.type === 'decision' && (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-gray-600">Editor:</span>
                          <span className="hash-display">
                            {formatAddress(event.data.editor.walletAddress)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-gray-600">Decision:</span>
                          <span className="font-semibold text-purple-600">
                            {event.data.decisionType.replace('_', ' ').toUpperCase()}
                          </span>
                        </div>
                      </>
                    )}

                    {/* Transaction Hash */}
                    {event.data.transactionHash && (
                      <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                        <span className="text-gray-600">Transaction:</span>
                        <a
                          href={`https://mumbai.polygonscan.com/tx/${event.data.transactionHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hash-display hover:bg-gray-200 transition-colors flex items-center gap-1"
                        >
                          {formatAddress(event.data.transactionHash)}
                          <FaExternalLinkAlt className="text-xs" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Blockchain Stats */}
      <div className="card mt-8 bg-gradient-to-r from-primary-50 to-secondary-50">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Blockchain Verification</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-gray-600">Submission Events</p>
            <p className="font-semibold text-primary-600">{auditData.blockchain.submissionEvents}</p>
          </div>
          <div>
            <p className="text-gray-600">Review Events</p>
            <p className="font-semibold text-green-600">{auditData.blockchain.reviewEvents}</p>
          </div>
          <div>
            <p className="text-gray-600">Decision Events</p>
            <p className="font-semibold text-purple-600">{auditData.blockchain.decisionEvents}</p>
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-4">
          All events are permanently recorded on the Polygon Mumbai blockchain
        </p>
      </div>
    </div>
  );
};

export default AuditTrail;
