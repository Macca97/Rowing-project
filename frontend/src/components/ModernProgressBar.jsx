import React from 'react';
import { Flag, Trophy } from 'lucide-react';

const ModernProgressBar = ({ current = 0, goal = 2000 }) => {
  // Ensure current and goal are numbers
  const currentDistance = Number(current) || 0;
  const distanceGoal = Number(goal) || 2000;
  
  // Calculate progress percentage (cap at 100%)
  const progressPercent = Math.min((currentDistance / distanceGoal) * 100, 100);
  
  // Generate milestones based on goal distance
  const generateMilestones = () => {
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
  };

  const milestones = generateMilestones();

  return (
    <div className="space-y-2 mb-4">
      <div className="flex justify-between items-center">
        <h2 className="text-sm font-semibold">Progress</h2>
        <div className="text-sm">
          <span className="font-bold">{Math.floor(currentDistance)}m</span>
          <span className="text-gray-400"> / {distanceGoal}m</span>
        </div>
      </div>

      <div className="relative h-8 bg-gray-700 rounded-full overflow-hidden">
        {/* Progress bar */}
        <div
          className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-600 to-blue-400 transition-all duration-300 ease-out"
          style={{ width: `${progressPercent}%` }}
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
                <Trophy className="absolute -top-6 -translate-x-1/2 h-4 w-4 text-yellow-400" />
              ) : (
                <Flag className="absolute -top-6 -translate-x-1/2 h-4 w-4 text-gray-400" />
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
            <div className="h-8 w-1 bg-white z-20 animate-pulse" />
          </div>
        )}
      </div>
    </div>
  );
};

export default ModernProgressBar;