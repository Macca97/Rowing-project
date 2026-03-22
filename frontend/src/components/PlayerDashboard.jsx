import React, { createContext, useContext } from 'react';
import { useRowingData } from '../context/RowingDataContext';
import VideoPlaceholder from './VideoPlaceholder';
import MetricsDisplay from './MetricsDisplay';
import PowerCurveChart from './PowerCurveChart';
import BedrockCoach from './BedrockCoach';
import './PlayerDashboard.css';

// Create a context to pass down the player ID to child components
export const PlayerContext = createContext(1);
export const usePlayerContext = () => useContext(PlayerContext);

const PlayerDashboard = ({ playerId }) => {
  // Section title font size - change this value to adjust all section titles
  const sectionTitleFontSize = '50px';
  
  // Provide player ID to all child components through context
  return (
    <PlayerContext.Provider value={playerId}>
      <div className="player-dashboard">
        {/* Top row */}
        <div className="flex flex-col h-[calc(50vh-3rem)]">
          {/* Top left - Video feed */}
          <div className="card h-full flex-1 overflow-hidden flex flex-col">
            {/* <h2 className="font-semibold" style={{ fontSize: sectionTitleFontSize }}>Rower {playerId} - Video Feed</h2> */}
            <div className="flex-1">
              <VideoPlaceholder />
            </div>
          </div>
        </div>

        <div className="flex flex-col h-[calc(50vh-3rem)]">
          {/* Top right - Metrics */}
          <div className="card h-full flex-1 overflow-hidden flex flex-col">
            {/* <h2 className="font-semibold" style={{ fontSize: sectionTitleFontSize }}>Rower {playerId} - Metrics</h2> */}
            <div className="flex-1 overflow-auto py-2">
              <MetricsDisplay playerId={playerId} />
            </div>
          </div>
        </div>

        {/* Bottom row */}
        <div className="flex flex-col h-[calc(50vh-3rem)]">
          {/* Bottom left - Force Curve */}
          <div className="card h-full flex-1 overflow-hidden flex flex-col">
            <h2 className="font-semibold" style={{ fontSize: sectionTitleFontSize }}>Rower {playerId} - Force Curve</h2>
            <div className="flex-1">
              <PowerCurveChart playerId={playerId} />
            </div>
          </div>
        </div>

        <div className="flex flex-col h-[calc(50vh-3rem)]">
          {/* Bottom right - AI Coach */}
          <div className="card h-full flex-1 overflow-hidden">
            <h2 className="font-semibold" style={{ fontSize: sectionTitleFontSize }}>Rower {playerId} - AI Coach</h2>
            <div className="h-[calc(100%-2.25rem)]">
              <BedrockCoach playerId={playerId} />
            </div>
          </div>
        </div>
      </div>
    </PlayerContext.Provider>
  );
};

export default PlayerDashboard;