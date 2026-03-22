import React, { useEffect, useState } from 'react';
import { useRowingData } from '../context/RowingDataContext';
// import { useRace, RACE_STATES } from '../context/RaceContext';
import rowerSvg from '../assets/rowing-lady-left-by-vexels.svg';

// SVG filters for coloring the rowers
const svgFilters = `
<svg width="0" height="0" style="position:absolute">
  <defs>
    <filter id="blue-filter">
      <feFlood flood-color="#FFCC00" flood-opacity="0.9" result="flood" />
      <feComposite in="SourceGraphic" in2="flood" operator="arithmetic" k1="0.5" k2="0.5" k3="0.5" k4="0" result="composite" />
      <feBlend in="SourceGraphic" in2="composite" mode="multiply" />
    </filter>
    <filter id="red-filter">
      <feColorMatrix type="matrix"
        values="1   0.5 0   0   0.1
                0.3 0.5 0   0   0.1
                0   0   0   0   0
                0   0   0   1   0" />
    </filter>
  </defs>
</svg>
`;

const RaceTrack = () => {
  // const { raceConfig, raceState, raceResults, distanceGoal } = useRace();
  const [rowers, setRowers] = useState([
    { id: "rower1", name: "Rower 1", color: "blue", distance: 0, isLeading: false },
    { id: "rower2", name: "Rower 2", color: "red", distance: 0, isLeading: false },
  ]);

  // Use rowing data from context when available
  const { playersData } = useRowingData();
  const [ distance_goal, setdistance_goal ] = useState(100);
  const [ winner_name, setWinner ] = useState("Rower 1");


  // Get actual data from context when available
  useEffect(() => {
    if (!playersData) return;
    if (playersData[1].workout_id === null || playersData[2].workout_id === null) return;
    setRowers((prev) => 
      prev.map((rower, index) => {
        const playerId = index + 1;
        const playerData = playersData[playerId];
        
        if (playerData && playerData.distance != 0) {
          console.log("Setting rower data 1");
          return {
            ...rower,
            distance: playerData.distance,
          };
        }
        return rower;
      })
    );
  }, [playersData]);

  // useEffect(() => {
  //   // Update player IDs
  //   if (playersData[1] && playersData[2]) {
  //     const newRowers = [
  //       { ...rowers[0], id: `rower${playersData[1].id || "rower 1"}`, isLeading: (playersData[1].distance <= playersData[2].distance) },
  //       { ...rowers[1], id: `rower${playersData[2].id || "rower 2"}`, isLeading: (playersData[1].distance > playersData[2].distance) }
  //     ];
  //     setRowers(newRowers);
  //   }
  // }, [playersData]);


  // // Update rowers from race configuration when it changes
  // useEffect(() => {
  //   if (raceConfig && raceConfig.participants) {
  //     // TEMPORARY FIX: Preserve default rower names regardless of config
  //     setRowers(raceConfig.participants.map((participant, index) => ({
  //       id: `rower${participant.id}`,
  //       // Always use "Rower 1" and "Rower 2" instead of participant.name
  //       name: index === 0 ? "Rower 1" : "Rower 2",
  //       color: participant.color,
  //       distance: 0,
  //       isLeading: false
  //     })));
  //   }
  // }, [raceConfig]);

  // Update rowers data based on race state and player data
  useEffect(() => {
    if (!playersData) return;
    console.log("got data")
    // Update distance goal
    if (playersData[1].distance_goal != 0) {
      setdistance_goal(playersData[1].distance_goal);
    } else if (playersData[1].workout_id === null || playersData[2].workout_id === null) {
      //set rowers to empty values
      console.log("resetting rowers to 0")
      setRowers(
        { id: "rower1", name: "Rower 1", color: "blue", distance: 0, isLeading: false },
        { id: "rower2", name: "Rower 2", color: "red", distance: 0, isLeading: false },
      );
      return;
    }

    if (playersData[1].workoutstatus === 10 || playersData[2].workoutstatus === 10) {
      if (playersData[1].distance === 0) {
        setWinner("Rower 1");
      } else {
        setWinner("Rower 2");
      }
    }
    console.log("here")
    // Only process data if we're in an active race state or showing results
    if (![11,12].includes(playersData[1].workoutstatus) && ![11,12].includes(playersData[2].workoutstatus)) {
      setRowers((prev) => {
        // Map player data to rowers
        console.log("Setting rowers 2")
        const newRowers = prev.map((rower, index) => {
          const playerId = index + 1;
          const playerData = playersData[playerId];
          
          return {
            ...rower,
            id: playerData?.player_id,
            distance: playerData?.distance || 0,
          };
        });
        
        // Determine who's leading
        const maxDistance = Math.max(...newRowers.map((r) => r.distance));
        const leadingRowers = newRowers.map((rower) => ({
          ...rower,
          isLeading: rower.distance != maxDistance && rower.distance > 0,
        }));
      

        return leadingRowers;
      });
    }
  }, [playersData]);

  // Calculate percentages for display
  const getProgressPercentage = (distance) => {
    //if (distance_goal === distance) return 0;
    return ((distance_goal - distance) / distance_goal) * 100;
  };

  return (
    <div className="race-track-container" style={{ width: '100%' }}>
      {/* SVG filters for coloring */}
      <div dangerouslySetInnerHTML={{ __html: svgFilters }} />

      <div className="race-track-header">
        <h2 className="race-track-title">
          {/* TEMPORARY FIX: Always show "Race" instead of conditional titles */}
          Let's get racing!
          {/* Original conditional rendering:
          {raceState === RACE_STATES.IDLE && "Race Ready"}
          {raceState === RACE_STATES.COUNTDOWN && "Race Starting..."}
          {raceState === RACE_STATES.RACING && "Race In Progress"}
          {raceState === RACE_STATES.PAUSED && "Race Paused"}
          {raceState === RACE_STATES.FINISHED && "Race Complete"}
          */}
        </h2>

        {/* Keep winner display logic intact */}
        {getProgressPercentage(rowers[0].distance) === 100 || getProgressPercentage(rowers[1].distance) === 100 && (
          <div className="race-winner">
            <span className="winner-icon">🏆</span>
            <span className="winner-text">{winner_name} Wins!</span>
          </div>
        )}
      </div>

      {/* Race track visualization */}
      <div className="race-tracks">
        {rowers.map((rower) => (
          <div key={rower.id} className="race-track-item">
            <div className="track-header">
              <div className="rower-info">
                <div className={`rower-color ${rower.color}`}></div>
                <span className="rower-name">{rower.name}</span>
                {/* TEMPORARY FIX: Remove undefined raceFinished variable that may cause errors */}
                {rower.isLeading && (
                  <span className="leading-badge">LEADING</span>
                )}
              </div>
              <div className="distance-info">
                <span className="current-distance">{Math.floor(distance_goal - rower.distance)}m</span>
                <span className="total-distance">/{distance_goal}m</span>
              </div>
            </div>

            <div className="track-bar">
              {/* Progress bar container with overflow hidden */}
              <div className="track-progress-container">
                {/* Progress bar */}
                <div
                  className={`track-progress ${rower.color}`}
                  style={{ width: `${getProgressPercentage(rower.distance)}%` }}
                ></div>
              </div>

              {/* Current position indicator */}
              <div
                className={`position-indicator ${rower.color}`}
                style={{ left: `${getProgressPercentage(rower.distance)}%` }}
              ></div>

              {/* Animated rower */}
              <div
                className={`rower-icon ${rower.color}`}
                style={{
                  left: `${getProgressPercentage(rower.distance)}%`,
                  /* TEMPORARY: Changed the orange rower to cyan (#00FFFF) for accessibility */
                  filter: rower.color === 'blue' ? 'invert(80%) sepia(55%) saturate(836%) hue-rotate(359deg) brightness(103%) contrast(102%)' : 'invert(87%) sepia(95%) saturate(4262%) hue-rotate(147deg) brightness(102%) contrast(101%)'
                }}
              >
                <img src={rowerSvg} alt="Rower" className="rower-svg" />
              </div>

              {/* Finish line */}
              <div className="finish-line">
                <div className="finish-line-flag">🏁</div>
              </div>

              {/* Distance markers */}
              {[25, 50, 75].map((percent) => (
                <div
                  key={percent}
                  className="distance-marker"
                  style={{ left: `${percent}%` }}
                >
                  <div className="marker-line"></div>
                  <span className="marker-text">
                    {Math.floor((percent / 100) * distance_goal)}m
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RaceTrack;

// Changes 31/05 by Daniel
// Removed dependencies on RaceContext
// Replaced dependencies with RowingDataContext (playersData)
// Need to test