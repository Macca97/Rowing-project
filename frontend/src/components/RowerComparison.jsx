import React, { useEffect, useState } from 'react';
import { useRowingData } from '../context/RowingDataContext';
// import { useRace, RACE_STATES } from '../context/RaceContext';

const RowerComparison = () => {
  const [rowers, setRowers] = useState([
    {
      id: "rower1",
      name: "Rower 1",
      color: "blue",
      strokeRate: 0,
      split: 0,
      power: 0,
      distance: 0,
    },
    {
      id: "rower2",
      name: "Rower 2",
      color: "red",
      strokeRate: 0,
      split: 0,
      power: 0,
      distance: 0,
    },
  ]);

  // Access rowing data and race state from context
  const { playersData } = useRowingData();
  // const { raceState, raceConfig } = useRace();

  // Update rower names from race config when it changes
  // useEffect(() => {
  //   if (raceConfig && raceConfig.participants) {
  //     setRowers(prev => prev.map((rower, index) => ({
  //       ...rower,
  //       name: raceConfig.participants[index]?.name || rower.name
  //     })));
  //   }
  // }, [raceConfig]);

  // Update with real data when available, based on race state
  useEffect(() => {
    if (!playersData) return;

    // Always update metrics when in race states
    if (playersData[1].workoutstatus === 1 || playersData[1].workoutstatus === 10) {
      setRowers((prev) =>
        prev.map((rower, index) => {
          const playerId = index + 1;
          const playerData = playersData[playerId];

          if (playerData) {
            return {
              ...rower,
              id: playerData.player_id, // Added getting playerid from the playerdata
              strokeRate: playerData.strokePerMinute || rower.strokeRate,
              split: playerData.pace500m || rower.split,
              power: playerData.powerWatts || rower.power,
              distance: playerData.distance || rower.distance,
            };
          }
          return rower;
        })
      );
    } else if (playersData[1].workoutstatus === 0) {
      // Show real-time data including distance when idle for setup/testing
      setRowers((prev) =>
        prev.map((rower, index) => {
          const playerId = index + 1;
          const playerData = playersData[playerId];

          if (playerData) {
            return {
              ...rower,
              strokeRate: playerData.strokePerMinute || 0,
              split: playerData.pace500m || 0,
              power: playerData.powerWatts || 0,
              distance: playerData.distance || 0,
            };
          }
          return {
            ...rower,
            strokeRate: 0,
            split: 0,
            power: 0,
            distance: 0
          };
        })
      );
    }
    // } else if (raceState === RACE_STATES.COUNTDOWN) {
    //   // During countdown, show real-time data but not distance
    //   setRowers((prev) =>
    //     prev.map((rower, index) => {
    //       const playerId = index + 1;
    //       const playerData = playersData[playerId];

    //       if (playerData) {
    //         return {
    //           ...rower,
    //           strokeRate: playerData.strokePerMinute || 0,
    //           split: playerData.pace500m || 0,
    //           power: playerData.powerWatts || 0,
    //           distance: 0, // Keep distance at 0 during countdown
    //         };
    //       }
    //       return rower;
    //     })
    //   );
    // }
  }, [playersData]);

  // Format split time (seconds) to MM:SS format
  const formatSplit = (seconds) => {
    if (seconds === 0) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // No simulation - only use real data
  // We've removed the simulation code to ensure we only show actual rowing data
  // The component will display zeros for metrics until real data is received

  // Calculate the difference between metrics
  const getMetricDifference = (metric1, metric2, metric) => {
    const diff = metric1 - metric2;
    if (diff === 0) return "0";
    
    // For split time, use whole numbers
    if (metric === "split") {
      return diff > 0 ? `+${Math.round(diff)}` : Math.round(diff).toString();
    }
    
    // For stroke rate and power, keep decimals
    return diff > 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1);
  };

  // Determine which value is better (higher stroke rate and power are better, lower split is better)
  const getBetterValue = (metric, value1, value2) => {
    if (metric === "split") {
      return value1 < value2 ? 0 : 1;
    } else {
      return value1 > value2 ? 0 : 1;
    }
  };

  return (
    <div className="rower-comparison-container" style={{ width: '100%' }}>
      <h2 className="comparison-title">Rower Comparison</h2>
      
      <div className="comparison-metrics">
        {/* Stroke Rate Comparison */}
        <div className="metric-card">
          <div className="metric-header">
            <span className="metric-icon">🔄</span>
            <h3 className="metric-title">Stroke Rate (spm)</h3>
          </div>

          <div className="metric-comparison">
            <div className="metric-value rower1">
              <div className="value" style={{ color: "#FFCC00" }}>{Math.round(rowers[0].strokeRate)}</div>
              <div className="label">{rowers[0].name}</div>
            </div>

            <div className="metric-difference">
              <div className={`difference ${
                getBetterValue("strokeRate", rowers[0].strokeRate, rowers[1].strokeRate) === 0
                  ? "better"
                  : "worse"
              }`}>
                {getMetricDifference(rowers[0].strokeRate, rowers[1].strokeRate, "strokeRate")}
              </div>
              <div className="label">Difference</div>
            </div>

            <div className="metric-value rower2">
              <div className="value" style={{ color: "#00FFFF"}}>{Math.round(rowers[1].strokeRate)}</div>
              <div className="label">{rowers[1].name}</div>
            </div>
          </div>
        </div>

        {/* Split Time Comparison */}
        <div className="metric-card split-section">
          <div className="metric-header">
            <span className="metric-icon">⏱️</span>
            <h3 className="metric-title">Split (/500m)</h3>
          </div>

          <div className="metric-comparison">
            <div className="metric-value rower1">
              <div className="value split-value" style={{ color: "#FFCC00" }}>{formatSplit(rowers[0].split)}</div>
              <div className="label">{rowers[0].name}</div>
            </div>

            <div className="metric-difference">
              <div className={`difference split-diff ${
                getBetterValue("split", rowers[0].split, rowers[1].split) === 0 
                  ? "better"
                  : "worse"
              }`}>
                {getMetricDifference(rowers[1].split, rowers[0].split, "split")}s
              </div>
              <div className="label">Difference</div>
            </div>

            <div className="metric-value rower2">
              <div className="value split-value" style={{ color: "#00FFFF" }}>{formatSplit(rowers[1].split)}</div>
              <div className="label">{rowers[1].name}</div>
            </div>
          </div>
        </div>

        {/* Power Comparison */}
        <div className="metric-card">
          <div className="metric-header">
            <span className="metric-icon">⚡</span>
            <h3 className="metric-title">Power (watts)</h3>
          </div>

          <div className="metric-comparison">
            <div className="metric-value rower1">
              <div className="value" style={{ color: "#FFCC00" }}>{Math.round(rowers[0].power)}</div>
              <div className="label">{rowers[0].name}</div>
            </div>

            <div className="metric-difference">
              <div className={`difference ${
                getBetterValue("power", rowers[0].power, rowers[1].power) === 0 
                  ? "better"
                  : "worse"
              }`}>
                {getMetricDifference(rowers[0].power, rowers[1].power, "power")}
              </div>
              <div className="label">Difference</div>
            </div>

            <div className="metric-value rower2">
              <div className="value" style={{ color: "#00FFFF" }}>{Math.round(rowers[1].power)}</div>
              <div className="label">{rowers[1].name}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RowerComparison;

// Changes 31/05 by Daniel
// Removed dependencies on RaceContext
// Replaced dependencies with RowingDataContext (playersData)
// Need to test