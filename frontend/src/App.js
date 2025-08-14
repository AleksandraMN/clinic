
import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Form from './components/Form';
import Login from './components/Login';
import ApplicationsTable from './components/ApplicationsTable';

function App() {
  useEffect(() => {
    // Check if we're on the root path and redirect to form
    if (window.location.pathname === '/') {
      window.location.href = '/form';
    }
  }, []);

  return (
    <Router>
      <Routes>
        <Route path="/form" element={<Form />} />
        <Route path="/login" element={<Login />} />
        <Route path="/applications" element={<ApplicationsTable />} />
        <Route path="*" element={<Navigate to="/form" />} />
      </Routes>
    </Router>
  );
}

export default App;
