import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Web3Provider } from './context/Web3Context';

// Layout
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import AuthorDashboard from './pages/AuthorDashboard';
import ReviewerDashboard from './pages/ReviewerDashboard';
import EditorDashboard from './pages/EditorDashboard';
import AuditTrail from './pages/AuditTrail';
import AdminPanel from './pages/AdminPanel';
import SubmitPaper from './pages/SubmitPaper';
import PaperDetails from './pages/PaperDetails';

function App() {
  return (
    <Web3Provider>
      <Router>
        <div className="flex flex-col min-h-screen">
          <Navbar />
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/author" element={<AuthorDashboard />} />
              <Route path="/reviewer" element={<ReviewerDashboard />} />
              <Route path="/editor" element={<EditorDashboard />} />
              <Route path="/submit" element={<SubmitPaper />} />
              <Route path="/paper/:paperId" element={<PaperDetails />} />
              <Route path="/audit/:paperId" element={<AuditTrail />} />
              <Route path="/admin" element={<AdminPanel />} />
            </Routes>
          </main>
          <Footer />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                duration: 3000,
                iconTheme: {
                  primary: '#4ade80',
                  secondary: '#fff',
                },
              },
              error: {
                duration: 5000,
                iconTheme: {
                  primary: '#ef4444',
                  secondary: '#fff',
                },
              },
            }}
          />
        </div>
      </Router>
    </Web3Provider>
  );
}

export default App;
