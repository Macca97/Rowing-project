import React from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import { RowingDataProvider } from './context/RowingDataContext';
import { ThemeProvider } from './context/ThemeContext';
import { RaceProvider } from './context/RaceContext';
import Navigation from './components/Navigation';
import AdminModernPage from './components/AdminModernPage';
import RaceDashboard from './components/RaceDashboard';
import HomePage from './components/HomePage';
import Rower1Dashboard from './components/Rower1Dashboard';
import Rower2Dashboard from './components/Rower2Dashboard';
import WebSocketHandler from './WebSocketHandler';

function App() {
  return (
    <ThemeProvider>
      <RowingDataProvider>
        <RaceProvider>
          <Router>
            <div className="App min-h-screen text-white" style={{
              background: `linear-gradient(-40deg, rgb(0,42,102,1) 20%, rgb(0,74,158,1) 60%, rgb(0,173,162,1) 99%)`
            }}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/rower1" element={<Rower1Dashboard />} />
                <Route path="/rower2" element={<Rower2Dashboard />} />
                <Route path="/admin" element={<AdminModernPage />} />
                <Route path="/race" element={<RaceDashboard />} />
              </Routes>
              <Navigation />
              <WebSocketHandler />
            </div>
          </Router>
        </RaceProvider>
      </RowingDataProvider>
    </ThemeProvider>
  );
}

export default App;
