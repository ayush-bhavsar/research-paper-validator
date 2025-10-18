import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useWeb3 } from '../../context/Web3Context';
import { FaWallet, FaSignOutAlt, FaUser } from 'react-icons/fa';

const Navbar = () => {
  const { account, isConnected, connectWallet, disconnectWallet, isConnecting } = useWeb3();
  const navigate = useNavigate();

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  };

  const handleDashboardClick = () => {
    // Navigate to appropriate dashboard based on user role
    // For now, default to author dashboard
    navigate('/author');
  };

  return (
    <nav className="bg-white shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo and Navigation */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-xl">RT</span>
              </div>
              <span className="font-bold text-xl text-gray-900 hidden sm:block">
                Research Tracker
              </span>
            </Link>

            {isConnected && (
              <div className="hidden md:flex ml-10 space-x-4">
                <Link
                  to="/submit"
                  className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  Submit Paper
                </Link>
                <Link
                  to="/author"
                  className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  My Papers
                </Link>
                <Link
                  to="/reviewer"
                  className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  Reviews
                </Link>
                <Link
                  to="/editor"
                  className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  Decisions
                </Link>
              </div>
            )}
          </div>

          {/* Wallet Connection */}
          <div className="flex items-center space-x-4">
            {isConnected ? (
              <>
                <button
                  onClick={handleDashboardClick}
                  className="flex items-center space-x-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                >
                  <FaUser className="text-gray-600" />
                  <span className="text-sm font-medium text-gray-700">
                    {formatAddress(account)}
                  </span>
                </button>
                <button
                  onClick={disconnectWallet}
                  className="flex items-center space-x-2 px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors"
                  title="Disconnect Wallet"
                >
                  <FaSignOutAlt />
                  <span className="hidden sm:inline text-sm font-medium">Disconnect</span>
                </button>
              </>
            ) : (
              <button
                onClick={connectWallet}
                disabled={isConnecting}
                className="flex items-center space-x-2 btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FaWallet />
                <span className="text-sm font-medium">
                  {isConnecting ? 'Connecting...' : 'Connect Wallet'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
