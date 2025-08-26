import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import AppDetail from './components/AppDetail';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/app/:appCode" element={<AppDetail />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
