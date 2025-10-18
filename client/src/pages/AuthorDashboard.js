import React, { useState, useEffect } from 'react';
import { useWeb3 } from '../context/Web3Context';
import { getAuthorPapers } from '../services/api';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FaFileAlt, FaPlus, FaSearch, FaEye } from 'react-icons/fa';
import { format } from 'date-fns';

const AuthorDashboard = () => {
  const { account, isConnected } = useWeb3();
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (isConnected && account) {
      loadPapers();
    }
  }, [isConnected, account]);

  const loadPapers = async () => {
    try {
      setLoading(true);
      const response = await getAuthorPapers(account);
      setPapers(response.papers || []);
    } catch (error) {
      console.error('Error loading papers:', error);
      toast.error('Failed to load papers');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      submitted: 'badge-pending',
      under_review: 'badge-under-review',
      revision_required: 'badge-revision',
      accepted: 'badge-accepted',
      rejected: 'badge-rejected',
    };
    return badges[status] || 'badge-pending';
  };

  const getStatusText = (status) => {
    return status.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };

  const filteredPapers = papers.filter(paper =>
    paper.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isConnected) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="card text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Please Connect Your Wallet
          </h2>
          <p className="text-gray-600">
            You need to connect your wallet to view your papers
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">My Papers</h1>
          <p className="text-gray-600 mt-2">
            View and manage your submitted research papers
          </p>
        </div>
        <Link
          to="/submit"
          className="flex items-center space-x-2 btn-primary"
        >
          <FaPlus />
          <span>Submit New Paper</span>
        </Link>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative">
          <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search papers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-10"
          />
        </div>
      </div>

      {/* Papers List */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="spinner border-primary-600"></div>
          <span className="ml-3 text-gray-600">Loading papers...</span>
        </div>
      ) : filteredPapers.length === 0 ? (
        <div className="card text-center py-12">
          <FaFileAlt className="text-6xl text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            {searchTerm ? 'No papers found' : 'No papers yet'}
          </h3>
          <p className="text-gray-600 mb-6">
            {searchTerm
              ? 'Try a different search term'
              : 'Submit your first research paper to get started'}
          </p>
          {!searchTerm && (
            <Link to="/submit" className="btn-primary inline-block">
              Submit Paper
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPapers.map((paper) => (
            <div key={paper.id} className="card hover:shadow-lg transition-shadow">
              <div className="flex flex-col md:flex-row justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="text-xl font-semibold text-gray-900">
                      {paper.title}
                    </h3>
                    <span className={`badge ${getStatusBadge(paper.status)} ml-4`}>
                      {getStatusText(paper.status)}
                    </span>
                  </div>

                  {paper.abstract && (
                    <p className="text-gray-600 mb-3 line-clamp-2">
                      {paper.abstract}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                    <span>Paper ID: #{paper.paperId}</span>
                    <span>•</span>
                    <span>
                      Submitted: {format(new Date(paper.submittedAt), 'MMM dd, yyyy')}
                    </span>
                    {paper.reviews && paper.reviews.length > 0 && (
                      <>
                        <span>•</span>
                        <span>{paper.reviews.length} Review(s)</span>
                      </>
                    )}
                  </div>

                  {paper.keywords && paper.keywords.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {paper.keywords.map((keyword, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs"
                        >
                          {keyword}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <Link
                    to={`/paper/${paper.paperId}`}
                    className="flex items-center justify-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
                  >
                    <FaEye />
                    <span>View Details</span>
                  </Link>
                  <Link
                    to={`/audit/${paper.paperId}`}
                    className="flex items-center justify-center space-x-2 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors text-sm font-medium"
                  >
                    <span>Audit Trail</span>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AuthorDashboard;
