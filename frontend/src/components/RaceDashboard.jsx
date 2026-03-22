import React, { useState } from 'react';
import './RaceDashboard.css';
import './RaceComponents.css';
import './RaceElements.css';
import RaceTrack from './RaceTrack';
import RowerComparison from './RowerComparison';
import RaceLeaderboard from './RaceLeaderboard';
// import { useRace, RACE_STATES } from '../context/RaceContext'; 
import { useRowingData } from '../context/RowingDataContext';

const RaceDashboard = () => {
  // const { raceState, countdown } = useRace(); 
  const { playersData } = useRowingData();
  
  // Configuration for leaderboard - default to 9 entries
  const [leaderboardConfig, setLeaderboardConfig] = useState({
    maxEntries: 9
  });
  
  const player1Status = playersData[1].workoutstatus
  const player2Status = playersData[2].workoutstatus

  return (
    <div className="race-dashboard">
      
      {/* Title Header */}
      <div className="race-title-header">
        <h1 className="race-main-title">Race Dashboard</h1>
        {/* Countdown Display (no controls) */}
        {/* CHANGED BELOW LINE TO REFERENCE PLAYER STATUS INSTEAD OF RACESTATE*/}
        {player1Status === 0 && player2Status === 0 && ( 
          <div className="race-countdown-display">
            {/*Commenting out countdown below*/}
            {/* <span className="countdown-number">{countdown}</span>  */}
            <span className="countdown-text">Race starting soon...</span>
          </div>
        )}
      </div>
      
      {/* Main Content */}
      <div style={{ width: '100%', maxWidth: '2000px', margin: '0 auto', padding: '0 20px', display: 'flex', justifyContent: 'center' }}>
        {/* Two-column layout: Race data on left, Leaderboard on right */}
        <div className="race-dashboard-layout">
          {/* Left column - Race visualization and metrics */}
          <div className="race-left-column">
            {/* Race track visualization */}
            <RaceTrack />
            
            {/* Rower comparison metrics */}
            <RowerComparison />
          </div>
          
          {/* Right column - Leaderboard - will match height of left column */}
          <div className="race-right-column">
            <div className="leaderboard-section">
              <RaceLeaderboard maxLeaderboardEntries={leaderboardConfig.maxEntries} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RaceDashboard;


// Changes 31/05 by Daniel
// Removed dependencies on RaceContext
// Replaced dependencies with RowingDataContext
// Need to test with data flowing through. Should say "Race starting soon..." when both rower status' are 0.