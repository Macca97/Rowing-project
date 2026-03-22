import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useRowingData } from '../context/RowingDataContext';
import { useRace, RACE_STATES } from '../context/RaceContext';
import './Navigation.css';

// Map race states to user-friendly display names
const getRaceStateDisplay = (raceState) => {
  switch (raceState) {
    case RACE_STATES.IDLE:
      return 'Ready';
    case RACE_STATES.COUNTDOWN:
      return 'Starting...';
    case RACE_STATES.RACING:
      return 'Racing';
    case RACE_STATES.FINISHED:
      return 'Finished';
    case RACE_STATES.PAUSED:
      return 'Paused';
    default:
      return 'Unknown';
  }
};

const Navigation = () => {
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { rowingData } = useRowingData();
  const { raceState, raceConfig, currentWorkoutId, distanceGoal } = useRace();
  
  // Use current workout ID from race context for persistence
  const workoutId = currentWorkoutId || rowingData?.workout_id || null;
  
  // Use race state instead of workout status
  const statusDisplay = getRaceStateDisplay(raceState);
  return (
    <div className="navigation">
      <div className="nav-left">
        <div className="nav-logo"></div>
        <div className="header-metrics">
          <div className="header-metric">
            <span className="header-metric-label">Workout ID:</span>
            <span className="header-metric-value" title={workoutId || 'No active workout'}>
              {workoutId ? `${workoutId.substring(0, 12)}...` : 'Not started'}
            </span>
          </div>
          <div className="header-metric">
            <span className="header-metric-label">Goal:</span>
            <span className="header-metric-value">{distanceGoal}m</span>
          </div>
          <div className="header-metric">
            <span className="header-metric-label">Status:</span>
            <span className="header-metric-value">{statusDisplay}</span>
          </div>
        </div>
      </div>
      <div className="nav-links">
        <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>
          Dashboard
        </Link>
        <Link to="/rower1" className={`nav-link ${location.pathname === '/rower1' ? 'active' : ''}`}>
          Rower 1
        </Link>
        <Link to="/rower2" className={`nav-link ${location.pathname === '/rower2' ? 'active' : ''}`}>
          Rower 2
        </Link>
        <Link to="/race" className={`nav-link ${location.pathname === '/race' ? 'active' : ''}`}>
          Race
        </Link>
        <Link to="/admin" className={`nav-link ${location.pathname === '/admin' ? 'active' : ''}`}>
          Admin
        </Link>
      </div>
    </div>
  );
};

export default Navigation;