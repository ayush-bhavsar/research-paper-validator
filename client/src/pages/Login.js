import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWeb3 } from '../context/Web3Context';
import { FaWallet, FaEthereum } from 'react-icons/fa';

const Login = () => {
  const { isConnected, connectWallet, isConnecting, account } = useWeb3();
  const navigate = useNavigate();

  useEffect(() => {
    if (isConnected && account) {
      // Redirect to dashboard after connection
      navigate('/author');
    }
  }, [isConnected, account, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-secondary-50">
      <div className="max-w-md w-full mx-4">
        <div className="card text-center">
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-full flex items-center justify-center">
              <FaEthereum className="text-4xl text-white" />
            </div>
          </div>

          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Connect Your Wallet
          </h1>
          <p className="text-gray-600 mb-8">
            Connect your Web3 wallet to access the Research Tracker platform
          </p>

          <button
            onClick={connectWallet}
            disabled={isConnecting}
            className="w-full flex items-center justify-center space-x-3 px-6 py-4 bg-gradient-to-r from-primary-600 to-secondary-600 text-white rounded-lg font-semibold text-lg hover:from-primary-700 hover:to-secondary-700 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FaWallet className="text-2xl" />
            <span>{isConnecting ? 'Connecting...' : 'Connect with MetaMask'}</span>
          </button>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-sm text-gray-500 mb-4">
              Supported Networks:
            </p>
            <div className="flex justify-center">
              <span className="badge badge-under-review">
                Polygon Mumbai Testnet
              </span>
            </div>
          </div>

          <div className="mt-6">
            <p className="text-xs text-gray-500">
              Don't have MetaMask?{' '}
              <a
                href="https://metamask.io/download/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-600 hover:text-primary-700 underline"
              >
                Install here
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
