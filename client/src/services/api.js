import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Upload file to IPFS
export const uploadFile = async (file, metadata = {}) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('metadata', JSON.stringify(metadata));

  const response = await api.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

// Upload JSON to IPFS
export const uploadJSON = async (data) => {
  const response = await api.post('/upload/json', { data });
  return response.data;
};

// Submit paper
export const submitPaper = async (paperData) => {
  const response = await api.post('/submit', paperData);
  return response.data;
};

// Get paper details
export const getPaper = async (paperId) => {
  const response = await api.get(`/submit/${paperId}`);
  return response.data;
};

// Get papers by author
export const getAuthorPapers = async (authorAddress) => {
  const response = await api.get(`/submit/author/${authorAddress}`);
  return response.data;
};

// Verify paper hash
export const verifyPaperHash = async (paperHash) => {
  const response = await api.post('/submit/verify', { paperHash });
  return response.data;
};

// Submit review
export const submitReview = async (reviewData) => {
  const response = await api.post('/review', reviewData);
  return response.data;
};

// Get reviews for paper
export const getPaperReviews = async (paperId) => {
  const response = await api.get(`/review/paper/${paperId}`);
  return response.data;
};

// Get reviews by reviewer
export const getReviewerReviews = async (reviewerAddress) => {
  const response = await api.get(`/review/reviewer/${reviewerAddress}`);
  return response.data;
};

// Submit decision
export const submitDecision = async (decisionData) => {
  const response = await api.post('/decision', decisionData);
  return response.data;
};

// Get decisions for paper
export const getPaperDecisions = async (paperId) => {
  const response = await api.get(`/decision/paper/${paperId}`);
  return response.data;
};

// Get decisions by editor
export const getEditorDecisions = async (editorAddress) => {
  const response = await api.get(`/decision/editor/${editorAddress}`);
  return response.data;
};

// Get audit trail
export const getAuditTrail = async (paperId) => {
  const response = await api.get(`/audit/${paperId}`);
  return response.data;
};

// Verify paper authenticity
export const verifyPaperAuthenticity = async (paperId) => {
  const response = await api.get(`/audit/verify/${paperId}`);
  return response.data;
};

// Get system statistics
export const getSystemStats = async () => {
  const response = await api.get('/audit/stats/overview');
  return response.data;
};

// User endpoints
export const registerUser = async (userData) => {
  const response = await api.post('/users/register', userData);
  return response.data;
};

export const getUser = async (walletAddress) => {
  const response = await api.get(`/users/${walletAddress}`);
  return response.data;
};

export const updateUser = async (walletAddress, userData) => {
  const response = await api.put(`/users/${walletAddress}`, userData);
  return response.data;
};

export default api;
