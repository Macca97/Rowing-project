import React, { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';

const DashboardHeader = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const { theme, toggleTheme } = useTheme();

  // Update the time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <header className="bg-gray-800 border-b border-gray-700">
      <div className="container-layout py-4 flex justify-between items-center">
        <div className="flex items-center space-x-3">
          {/* Logo placeholder - replace with actual logo */}
          <div className="h-10 w-10 bg-blue-500 rounded-lg flex items-center justify-center">
            <span className="font-bold text-white">AWS</span>
          </div>
          <h1 className="text-xl font-bold text-white">AWS Summit Sydney - Rowing Experience</h1>
        </div>

        <div className="flex items-center space-x-4">
          {/* Clock display */}
          <div className="text-sm text-gray-300">
            {currentTime.toLocaleTimeString()}
          </div>
          
          {/* Theme toggle button */}
          <button 
            onClick={toggleTheme}
            className="px-3 py-1 rounded-md text-sm bg-gray-700 hover:bg-gray-600 transition-colors"
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
        </div>
      </div>
    </header>
  );
};

export default DashboardHeader;