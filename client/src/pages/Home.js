import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useWeb3 } from '../context/Web3Context';
import { FaFileAlt, FaUserCheck, FaGavel, FaShieldAlt, FaEthereum } from 'react-icons/fa';

const Home = () => {
  const { isConnected, connectWallet } = useWeb3();
  const navigate = useNavigate();

  const features = [
    {
      icon: <FaFileAlt className="text-4xl text-primary-500" />,
      title: 'Submit Papers',
      description: 'Authors can submit research papers securely to IPFS with blockchain verification.',
    },
    {
      icon: <FaUserCheck className="text-4xl text-green-500" />,
      title: 'Peer Review',
      description: 'Reviewers upload reviews that are permanently recorded on the blockchain.',
    },
    {
      icon: <FaGavel className="text-4xl text-purple-500" />,
      title: 'Editorial Decisions',
      description: 'Editors record publication decisions with complete transparency.',
    },
    {
      icon: <FaShieldAlt className="text-4xl text-blue-500" />,
      title: 'Verify Authenticity',
      description: 'Public users can verify document authenticity using blockchain hashes.',
    },
  ];

  const handleGetStarted = () => {
    if (isConnected) {
      navigate('/submit');
    } else {
      connectWallet();
    }
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-primary-600 via-primary-700 to-secondary-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <FaEthereum className="text-6xl animate-pulse" />
            </div>
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              Blockchain-Based Academic Research Tracker
            </h1>
            <p className="text-xl md:text-2xl text-primary-100 mb-8 max-w-3xl mx-auto">
              Decentralized, transparent, and immutable tracking of research paper submissions,
              peer reviews, and publication decisions.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={handleGetStarted}
                className="px-8 py-4 bg-white text-primary-600 rounded-lg font-semibold text-lg hover:bg-gray-100 transition-colors shadow-lg"
              >
                {isConnected ? 'Submit Paper' : 'Connect Wallet to Start'}
              </button>
              <button
                onClick={() => navigate('/audit/1')}
                className="px-8 py-4 bg-transparent border-2 border-white text-white rounded-lg font-semibold text-lg hover:bg-white hover:text-primary-600 transition-colors"
              >
                View Demo
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Key Features
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            A complete ecosystem for transparent and verifiable academic research publication
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, index) => (
            <div
              key={index}
              className="card hover:shadow-xl transition-shadow duration-300 text-center"
            >
              <div className="flex justify-center mb-4">{feature.icon}</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                {feature.title}
              </h3>
              <p className="text-gray-600">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* How It Works */}
      <div className="bg-gray-50 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              How It Works
            </h2>
          </div>

          <div className="space-y-8">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="flex-shrink-0 w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
                <span className="text-2xl font-bold text-primary-600">1</span>
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Author Submits Paper
                </h3>
                <p className="text-gray-600">
                  Paper is uploaded to IPFS. Hash and CID are recorded on blockchain with metadata stored in PostgreSQL.
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="flex-shrink-0 w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <span className="text-2xl font-bold text-green-600">2</span>
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Reviewers Add Reviews
                </h3>
                <p className="text-gray-600">
                  Peer reviewers upload their reviews to IPFS. Review hashes are recorded on-chain linking to the paper.
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="flex-shrink-0 w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center">
                <span className="text-2xl font-bold text-purple-600">3</span>
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Editor Makes Decision
                </h3>
                <p className="text-gray-600">
                  Editorial decision (accept/reject/revision) is recorded on blockchain with complete audit trail.
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="flex-shrink-0 w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-2xl font-bold text-blue-600">4</span>
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Public Verification
                </h3>
                <p className="text-gray-600">
                  Anyone can verify paper authenticity by checking blockchain records against document hashes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-gradient-to-r from-primary-600 to-secondary-600 text-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Ready to Get Started?
          </h2>
          <p className="text-xl text-primary-100 mb-8">
            Connect your wallet and start tracking research papers on the blockchain
          </p>
          <button
            onClick={handleGetStarted}
            className="px-8 py-4 bg-white text-primary-600 rounded-lg font-semibold text-lg hover:bg-gray-100 transition-colors shadow-lg"
          >
            {isConnected ? 'Go to Dashboard' : 'Connect Wallet Now'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Home;
