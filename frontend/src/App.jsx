import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Common/Layout';
import Dashboard from './pages/Dashboard';
import DoctorList from './pages/DoctorList';
import DoctorDetails from './pages/DoctorDetails';
import InteractionHistory from './pages/InteractionHistory';
import InteractionForm from './pages/InteractionForm';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';

const App = () => {
  return (
    <Router>
      <Routes>
        {/* Protected Routes enclosed in Layout */}
        <Route path="/dashboard" element={<Layout><Dashboard /></Layout>} />
        <Route path="/doctors" element={<Layout><DoctorList /></Layout>} />
        <Route path="/doctors/:id" element={<Layout><DoctorDetails /></Layout>} />
        <Route path="/interactions" element={<Layout><InteractionHistory /></Layout>} />
        <Route path="/interactions/create" element={<Layout><InteractionForm /></Layout>} />
        <Route path="/chat" element={<Navigate to="/interactions/create" replace />} />
        <Route path="/analytics" element={<Layout><Analytics /></Layout>} />
        <Route path="/settings" element={<Layout><Settings /></Layout>} />

        {/* Fallbacks */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
};

export default App;
