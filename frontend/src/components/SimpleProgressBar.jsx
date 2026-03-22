import React from 'react';

const SimpleProgressBar = ({ current = 0, goal = 2000 }) => {
  // Distance is already a whole number from context
  const currentDistance = current || 0;
  const distanceGoal = goal || 2000;
  
  // Calculate progress percentage (cap at 100%)
  const progressPercent = Math.min((currentDistance / distanceGoal) * 100, 100);
  
  return (
    <div className="w-full mb-6 p-4 bg-gray-700 rounded-lg">
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-sm font-medium">Distance Progress</h3>
        <div className="text-sm">
          <span className="font-bold">{currentDistance}m</span>
          <span className="text-gray-400"> / {distanceGoal}m</span>
        </div>
      </div>

      <div className="w-full h-6 bg-gray-800 rounded-full overflow-hidden">
        <div 
          className="h-full bg-blue-500 rounded-full transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        ></div>
      </div>
    </div>
  );
};

export default SimpleProgressBar;