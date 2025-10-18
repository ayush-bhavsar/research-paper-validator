import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWeb3 } from '../context/Web3Context';
import { uploadFile, uploadJSON, submitPaper } from '../services/api';
import { ethers } from 'ethers';
import toast from 'react-hot-toast';
import { FaUpload, FaSpinner } from 'react-icons/fa';

const SubmitPaper = () => {
  const { account, isConnected } = useWeb3();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    abstract: '',
    keywords: '',
    authors: '',
  });
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (selectedFile.type !== 'application/pdf') {
        toast.error('Please select a PDF file');
        return;
      }
      if (selectedFile.size > 50 * 1024 * 1024) {
        toast.error('File size should be less than 50MB');
        return;
      }
      setFile(selectedFile);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isConnected) {
      toast.error('Please connect your wallet first');
      return;
    }

    if (!file) {
      toast.error('Please select a PDF file');
      return;
    }

    setLoading(true);

    try {
      // Step 1: Upload file to IPFS
      setUploadProgress('Uploading file to IPFS...');
      const fileReader = new FileReader();
      
      const fileContent = await new Promise((resolve, reject) => {
        fileReader.onload = (e) => resolve(e.target.result);
        fileReader.onerror = reject;
        fileReader.readAsArrayBuffer(file);
      });

      const uploadResponse = await uploadFile(file, {
        title: formData.title,
        author: account,
        timestamp: Date.now()
      });

      toast.success('File uploaded to IPFS');
      console.log('IPFS CID:', uploadResponse.cid);

      // Step 2: Generate paper hash
      setUploadProgress('Generating paper hash...');
      const fileBuffer = new Uint8Array(fileContent);
      const paperHash = ethers.keccak256(fileBuffer);

      // Step 3: Submit paper data
      setUploadProgress('Submitting paper to blockchain...');
      const paperData = {
        title: formData.title,
        abstract: formData.abstract,
        keywords: formData.keywords.split(',').map(k => k.trim()).filter(k => k),
        authors: formData.authors ? JSON.parse(formData.authors) : null,
        ipfsCID: uploadResponse.cid,
        authorAddress: account,
        fileContent: paperHash // Send hash instead of full content
      };

      const response = await submitPaper(paperData);

      toast.success('Paper submitted successfully!');
      console.log('Paper submitted:', response);

      // Navigate to paper details
      setTimeout(() => {
        navigate(`/paper/${response.paper.paperId}`);
      }, 2000);

    } catch (error) {
      console.error('Submission error:', error);
      toast.error(error.response?.data?.error || 'Failed to submit paper');
    } finally {
      setLoading(false);
      setUploadProgress('');
    }
  };

  if (!isConnected) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="card text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Please Connect Your Wallet
          </h2>
          <p className="text-gray-600">
            You need to connect your wallet to submit a paper
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Submit Research Paper</h1>
        <p className="text-gray-600 mt-2">
          Upload your research paper to IPFS and record it on the blockchain
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card">
        <div className="space-y-6">
          {/* Title */}
          <div>
            <label className="label">Title *</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              required
              className="input-field"
              placeholder="Enter paper title"
            />
          </div>

          {/* Abstract */}
          <div>
            <label className="label">Abstract *</label>
            <textarea
              name="abstract"
              value={formData.abstract}
              onChange={handleInputChange}
              required
              rows={6}
              className="input-field"
              placeholder="Enter paper abstract"
            />
          </div>

          {/* Keywords */}
          <div>
            <label className="label">Keywords</label>
            <input
              type="text"
              name="keywords"
              value={formData.keywords}
              onChange={handleInputChange}
              className="input-field"
              placeholder="machine learning, blockchain, AI (comma-separated)"
            />
            <p className="text-sm text-gray-500 mt-1">
              Separate keywords with commas
            </p>
          </div>

          {/* Co-Authors (JSON) */}
          <div>
            <label className="label">Co-Authors (Optional)</label>
            <textarea
              name="authors"
              value={formData.authors}
              onChange={handleInputChange}
              rows={3}
              className="input-field font-mono text-sm"
              placeholder='[{"name": "John Doe", "email": "john@example.com"}]'
            />
            <p className="text-sm text-gray-500 mt-1">
              Enter as JSON array (optional)
            </p>
          </div>

          {/* File Upload */}
          <div>
            <label className="label">Upload PDF *</label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-primary-400 transition-colors">
              <div className="space-y-1 text-center">
                <FaUpload className="mx-auto h-12 w-12 text-gray-400" />
                <div className="flex text-sm text-gray-600">
                  <label
                    htmlFor="file-upload"
                    className="relative cursor-pointer bg-white rounded-md font-medium text-primary-600 hover:text-primary-500 focus-within:outline-none"
                  >
                    <span>Upload a file</span>
                    <input
                      id="file-upload"
                      name="file-upload"
                      type="file"
                      accept=".pdf"
                      className="sr-only"
                      onChange={handleFileChange}
                      disabled={loading}
                    />
                  </label>
                  <p className="pl-1">or drag and drop</p>
                </div>
                <p className="text-xs text-gray-500">PDF up to 50MB</p>
                {file && (
                  <p className="text-sm text-green-600 mt-2">
                    Selected: {file.name}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Progress */}
          {loading && uploadProgress && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center space-x-3">
                <FaSpinner className="animate-spin text-blue-600" />
                <span className="text-blue-800">{uploadProgress}</span>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex gap-4">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <FaSpinner className="animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <FaUpload />
                  <span>Submit Paper</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('/author')}
              disabled={loading}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </div>
      </form>

      {/* Info Box */}
      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="font-semibold text-blue-900 mb-2">What happens next?</h3>
        <ul className="list-disc list-inside text-sm text-blue-800 space-y-1">
          <li>Your paper will be uploaded to IPFS (decentralized storage)</li>
          <li>Paper hash and metadata will be recorded on Polygon blockchain</li>
          <li>You'll receive a unique Paper ID for tracking</li>
          <li>Transaction hash will be provided for verification</li>
        </ul>
      </div>
    </div>
  );
};

export default SubmitPaper;
