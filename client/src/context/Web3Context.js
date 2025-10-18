import React, { createContext, useState, useEffect, useContext } from 'react';
import { ethers } from 'ethers';
import toast from 'react-hot-toast';

const Web3Context = createContext();

export const useWeb3 = () => {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error('useWeb3 must be used within a Web3Provider');
  }
  return context;
};

export const Web3Provider = ({ children }) => {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [contracts, setContracts] = useState({
    submission: null,
    review: null,
    decision: null
  });

  // Import contract ABIs
  const SubmissionABI = require('../abis/SubmissionRegistry.json');
  const ReviewABI = require('../abis/ReviewRegistry.json');
  const DecisionABI = require('../abis/DecisionRegistry.json');

  // Check if MetaMask is installed
  const isMetaMaskInstalled = () => {
    return typeof window !== 'undefined' && typeof window.ethereum !== 'undefined';
  };

  // Initialize contracts
  const initializeContracts = (signerOrProvider) => {
    try {
      const submissionContract = new ethers.Contract(
        process.env.REACT_APP_SUBMISSION_CONTRACT_ADDRESS,
        SubmissionABI,
        signerOrProvider
      );

      const reviewContract = new ethers.Contract(
        process.env.REACT_APP_REVIEW_CONTRACT_ADDRESS,
        ReviewABI,
        signerOrProvider
      );

      const decisionContract = new ethers.Contract(
        process.env.REACT_APP_DECISION_CONTRACT_ADDRESS,
        DecisionABI,
        signerOrProvider
      );

      setContracts({
        submission: submissionContract,
        review: reviewContract,
        decision: decisionContract
      });

      return { submissionContract, reviewContract, decisionContract };
    } catch (error) {
      console.error('Error initializing contracts:', error);
      return null;
    }
  };

  // Connect wallet
  const connectWallet = async () => {
    if (!isMetaMaskInstalled()) {
      toast.error('Please install MetaMask to use this application');
      return;
    }

    setIsConnecting(true);

    try {
      // Request account access
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      });

      // Get provider and signer
      const web3Provider = new ethers.BrowserProvider(window.ethereum);
      const web3Signer = await web3Provider.getSigner();
      const network = await web3Provider.getNetwork();

      // Check if on correct network
      const targetChainId = parseInt(process.env.REACT_APP_CHAIN_ID);
      if (Number(network.chainId) !== targetChainId) {
        toast.error(`Please switch to Mumbai Testnet (Chain ID: ${targetChainId})`);
        await switchNetwork(targetChainId);
        return;
      }

      setAccount(accounts[0]);
      setProvider(web3Provider);
      setSigner(web3Signer);
      setChainId(Number(network.chainId));

      // Initialize contracts
      initializeContracts(web3Signer);

      toast.success('Wallet connected successfully!');
      console.log('Connected account:', accounts[0]);
    } catch (error) {
      console.error('Error connecting wallet:', error);
      toast.error('Failed to connect wallet');
    } finally {
      setIsConnecting(false);
    }
  };

  // Disconnect wallet
  const disconnectWallet = () => {
    setAccount(null);
    setProvider(null);
    setSigner(null);
    setChainId(null);
    setContracts({ submission: null, review: null, decision: null });
    toast.success('Wallet disconnected');
  };

  // Switch network
  const switchNetwork = async (targetChainId) => {
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${targetChainId.toString(16)}` }]
      });
    } catch (error) {
      // If network doesn't exist, add it
      if (error.code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: `0x${targetChainId.toString(16)}`,
                chainName: 'Mumbai Testnet',
                nativeCurrency: {
                  name: 'MATIC',
                  symbol: 'MATIC',
                  decimals: 18
                },
                rpcUrls: ['https://rpc-mumbai.maticvigil.com/'],
                blockExplorerUrls: ['https://mumbai.polygonscan.com/']
              }
            ]
          });
        } catch (addError) {
          console.error('Error adding network:', addError);
          toast.error('Failed to add network');
        }
      } else {
        console.error('Error switching network:', error);
        toast.error('Failed to switch network');
      }
    }
  };

  // Listen for account changes
  useEffect(() => {
    if (!isMetaMaskInstalled()) return;

    const handleAccountsChanged = (accounts) => {
      if (accounts.length === 0) {
        disconnectWallet();
      } else if (accounts[0] !== account) {
        setAccount(accounts[0]);
        toast.info('Account changed');
      }
    };

    const handleChainChanged = (chainIdHex) => {
      const newChainId = parseInt(chainIdHex, 16);
      setChainId(newChainId);
      
      const targetChainId = parseInt(process.env.REACT_APP_CHAIN_ID);
      if (newChainId !== targetChainId) {
        toast.warning(`Please switch to Mumbai Testnet (Chain ID: ${targetChainId})`);
      }
      
      // Reload the page on chain change (recommended by MetaMask)
      window.location.reload();
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);

    return () => {
      if (window.ethereum.removeListener) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      }
    };
  }, [account]);

  // Auto-connect if previously connected
  useEffect(() => {
    const checkConnection = async () => {
      if (!isMetaMaskInstalled()) return;

      try {
        const accounts = await window.ethereum.request({
          method: 'eth_accounts'
        });

        if (accounts.length > 0) {
          await connectWallet();
        }
      } catch (error) {
        console.error('Error checking connection:', error);
      }
    };

    checkConnection();
  }, []);

  const value = {
    account,
    provider,
    signer,
    chainId,
    contracts,
    isConnecting,
    isConnected: !!account,
    connectWallet,
    disconnectWallet,
    switchNetwork,
    isMetaMaskInstalled: isMetaMaskInstalled()
  };

  return <Web3Context.Provider value={value}>{children}</Web3Context.Provider>;
};

export default Web3Context;
