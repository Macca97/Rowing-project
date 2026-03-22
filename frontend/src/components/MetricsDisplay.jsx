import React, { useMemo } from 'react';
import { useRowingData } from '../context/RowingDataContext';
import { useRace, RACE_STATES } from '../context/RaceContext';
import './MetricsDisplay.css';
import DistanceDonut from './DistanceDonut';
import DistanceProgressLine from './DistanceProgressLine';
import { Ruler, Timer, Activity, TrendingDown, BarChart, Flame } from 'lucide-react';

const MetricCard = ({ icon, label, value, unit, change, changeDirection }) => (
  <div className="metric-card bg-gray-700 p-2 rounded-lg flex flex-col justify-between">
    <div className="flex items-center">
      <div className="icon-container">
        {icon}
      </div>
      <span className="text-lg text-gray-300 font-medium">{label}</span>
    </div>
    <div className="flex items-end justify-between">
      <span className="text-3xl font-bold">{value}{unit ? ` ${unit}` : ''}</span>
      {change && (
        <span
          className={`text-base ${
            changeDirection === "up"
              ? "text-green-400"
              : changeDirection === "down"
                ? "text-red-400"
                : "text-gray-400"
          }`}
        >
          {change}
        </span>
      )}
    </div>
  </div>
);

const formatTime = (seconds) => {
  if (!seconds) return '00:00';

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
};

const formatNumber = (value) => {
  if (value === null || value === undefined) return '0';

  // Convert to number if it's a string
  const num = Number(value);

  // Check if it's a valid number
  if (isNaN(num)) return '0';

  // Format to 2 decimal places
  return Number(num.toFixed(2)).toString();
};

const calculateChangeDirection = (current, previous) => {
  if (!previous || previous === current) return "neutral";
  return current > previous ? "up" : "down";
};

const MetricsDisplay = ({ playerId }) => {
  // Use player-specific data if a playerId is provided
  const { rowingData } = useRowingData(playerId);
  // Get race state from context
  const { raceState } = useRace();
  
  // Debug logging to check values
  React.useEffect(() => {
    if (rowingData?.distance !== undefined) {
      // console.log('MetricsDisplay Values for Player ' + playerId + ':', {
      //   playerId,
      //   websocketDistance: rowingData.distance, // Now treated as traveled distance
      //   websocketDistanceGoal: rowingData.distance_goal,
      //   calculatedRemaining: Math.max((rowingData?.distance_goal || 100) - (rowingData?.distance || 0), 0),
      //   distancePercentage: Math.round((rowingData?.distance || 0) / (rowingData?.distance_goal || 100) * 100),
      //   standby: rowingData.standby,
      //   raceState: raceState,
      //   timestamp: new Date().toLocaleTimeString()
      // });
    }
  }, [rowingData?.distance, rowingData?.distance_goal, playerId, raceState]);
  

  // Store previous values to calculate trends
  const [previousValues, setPreviousValues] = React.useState({
    strokeRate: 0,
    pace: 0,
    power: 0,
    distance: 0,
    calories: 0
  });

  // Update previous values when new data arrives
  React.useEffect(() => {
    if (rowingData) {
      setPreviousValues(prev => ({
        strokeRate: rowingData.strokePerMinute ? Number(rowingData.strokePerMinute) : prev.strokeRate,
        pace: rowingData.pace500m ? Number(rowingData.pace500m) : prev.pace,
        power: rowingData.powerWatts ? Number(rowingData.powerWatts) : prev.power,
        distance: rowingData.distance ? Number(rowingData.distance) : prev.distance,
        calories: rowingData.calories ? Number(rowingData.calories) : prev.calories
      }));
    }
  }, [rowingData]);

  // Calculate stroke rate change direction
  const strokeRateDirection = useMemo(() => {
    if (!rowingData?.strokePerMinute) return "neutral";
    const current = Number(rowingData.strokePerMinute);
    return calculateChangeDirection(current, previousValues.strokeRate);
  }, [rowingData?.strokePerMinute, previousValues.strokeRate]);

  // Calculate pace change direction (lower is better)
  const paceDirection = useMemo(() => {
    if (!rowingData?.pace500m) return "neutral";
    const current = Number(rowingData.pace500m);
    // For pace, "up" actually means the pace got faster (numerically lower)
    return current < previousValues.pace ? "up" : current > previousValues.pace ? "down" : "neutral";
  }, [rowingData?.pace500m, previousValues.pace]);

  // Calculate power change direction
  const powerDirection = useMemo(() => {
    if (!rowingData?.powerWatts) return "neutral";
    const current = Number(rowingData.powerWatts);
    return calculateChangeDirection(current, previousValues.power);
  }, [rowingData?.powerWatts, previousValues.power]);

  // Calculate calories change direction
  const caloriesDirection = useMemo(() => {
    if (!rowingData?.calories) return "neutral";
    const current = Number(rowingData.calories);
    return calculateChangeDirection(current, previousValues.calories);
  }, [rowingData?.calories, previousValues.calories]);

  return (
    <div className="flex flex-col h-full justify-between">
      <div className="grid grid-cols-3 gap-2 flex-1">
        <MetricCard
          icon={<Activity className="h-10 w-10 text-red-400" />}
          label="Stroke Rate"
          value={rowingData?.strokePerMinute || '0'}
          unit="spm"
          changeDirection={strokeRateDirection}
        />
        <div className="metric-card bg-gray-700 p-2 rounded-lg flex flex-col justify-between">
          <div className="flex items-center">
            <div className="icon-container">
              <TrendingDown className="h-10 w-10 text-yellow-400" />
            </div>
            <span className="text-lg text-gray-300 font-medium">Split</span>
          </div>
          <div className="flex items-end justify-between">
            <div className="flex items-baseline">
              <span className="text-3xl font-bold">{formatTime(rowingData?.pace500m) || '0:00'}</span>
              <span className="pace-unit text-sm font-medium text-gray-400">/500m</span>
            </div>
          </div>
        </div>
        <MetricCard
          icon={<Ruler className="h-10 w-10 text-blue-400" />}
          label="Distance"
          value={Math.floor(rowingData?.distance_goal - rowingData?.distance)}
          unit="m"
        />
        <MetricCard
          icon={<Timer className="h-10 w-10 text-green-400" />}
          label="Time"
          value={formatTime(rowingData?.time) || '00:00'}
        />
        <MetricCard
          icon={<BarChart className="h-10 w-10 text-purple-400" />}
          label="Power"
          value={formatNumber(rowingData?.powerWatts) || '0'}
          unit="watts"
          changeDirection={powerDirection}
        />
        <MetricCard
          icon={<Flame className="h-10 w-10 text-orange-400" />}
          label="Calories"
          value={rowingData?.calories || '0'}
          unit="cal"
          changeDirection={caloriesDirection}
        />
      </div>

      {/* Full width distance progress bar with milestones */}
      <div className="flex-none mt-2">
        <DistanceProgressLine
          current={rowingData?.distance}
          rowingData={rowingData}
        />
      </div>
    </div>
  );
};

export default MetricsDisplay;