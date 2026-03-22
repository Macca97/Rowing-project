import React, { useMemo } from 'react';
import { Flag, Trophy } from 'lucide-react';
import { useRace, RACE_STATES } from '../context/RaceContext';
import { usePlayerContext } from './PlayerDashboard';
import './MetricsDisplay.css'; // Import the CSS file

const DistanceProgressLine = ({ current = 0, rowingData }) => {
  // Get race state from context
  const { raceState } = useRace();
  // Get player ID from context
  const playerId = usePlayerContext();
  
  // Use distance_goal from rowingData if available, otherwise use a default
  const distanceGoal = rowingData?.distance_goal || 100;
  
  // Current represents distance traveled from the websocket
  // Show no progress when race is idle or in standby mode
  const isIdle = raceState === RACE_STATES.IDLE || raceState === RACE_STATES.STANDBY;
  // The distance from WebSocket represents the traveled distance directly, not remaining
  const distanceTraveled = isIdle ? 0 : (current || 0);
  // Calculate the remaining distance if needed
  const distanceRemaining = Math.max(distanceGoal - distanceTraveled, 0);
  
  // Calculate progress percentage based on distance traveled
  const progressPercent = Math.floor(((rowingData?.distance_goal - rowingData?.distance))*100/rowingData?.distance_goal);
  
  // Set color based on player ID - matches the RaceTrack colors
  const progressBarColor = playerId === 1 
    ? "#FFCC00" // Yellow for rower 1 (blue in RaceTrack)
    : "#00FFFF"; // Cyan for rower 2 (red in RaceTrack)
  
  // Generate milestones automatically based on goal distance
  const milestones = useMemo(() => {
    const result = [];
    // For shorter workouts, use quarters
    if (distanceGoal <= 1000) {
      for (let i = 1; i <= 4; i++) {
        result.push(Math.round((distanceGoal / 4) * i));
      }
    } 
    // For longer workouts, use 500m increments
    else {
      for (let i = 500; i <= distanceGoal; i += 500) {
        result.push(i);
      }
      // Make sure the goal is included
      if (!result.includes(distanceGoal)) {
        result.push(distanceGoal);
      }
    }
    return result;
  }, [distanceGoal]);

  return (
    <div className="progress-container space-y-1">
      <div className="flex justify-between items-center">
        <h3 className="distance-progress-title font-medium">Distance Progress</h3>
        <div className="distance-numbers">
          <span className="font-bold">{Math.floor(rowingData?.distance_goal - rowingData?.distance)}m</span>
          <span className="text-gray-400"> / {rowingData?.distance_goal}m</span>
        </div>
      </div>

      <div className="progress-bar-custom relative bg-gray-700 rounded-lg overflow-hidden">
        {/* Progress bar with player-specific color */}
        <div
          className="absolute top-0 left-0 h-full transition-all duration-300 ease-out"
          style={{ 
            width: `${progressPercent}%`,
            backgroundColor: progressBarColor
          }}
        />

        {/* Milestones */}
        {milestones.map((milestone, index) => {
          const milestonePosition = (milestone / distanceGoal) * 100;
          const isFinalMilestone = milestone === distanceGoal;
          
          return (
            <div
              key={index}
              className="absolute top-0 h-full flex items-center justify-center"
              style={{ left: `${milestonePosition}%` }}
            >
              <div className="h-full w-0.5 bg-gray-600 z-10" />
              
              {/* Trophy for goal, flag for other milestones */}
              {isFinalMilestone ? (
                <Trophy className="absolute -top-6 -translate-x-1/2 h-5 w-5 text-yellow-400" />
              ) : (
                <Flag className="absolute -top-6 -translate-x-1/2 h-5 w-5 text-gray-400" />
              )}
              
              {/* Only show milestone labels for the first, middle and last milestone to avoid crowding */}
              {(index === 0 || index === Math.floor(milestones.length / 2) || isFinalMilestone) && (
                <span className="absolute -bottom-6 text-xs text-gray-400 -translate-x-1/2">
                  {milestone}m
                </span>
              )}
            </div>
          );
        })}

        {/* Current position indicator - only show if there's progress */}
        {progressPercent > 0 && (
          <div 
            className="absolute top-0 h-full flex items-center" 
            style={{ left: `${progressPercent}%` }}
          >
            <div 
              className="h-full w-1 z-20 animate-pulse" 
              style={{
                backgroundColor: playerId === 1 ? "#FFEE80" : "#80FFFF" // Lighter version of the player color
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default DistanceProgressLine;