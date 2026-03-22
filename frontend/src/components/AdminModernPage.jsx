import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRowingData } from '../context/RowingDataContext';
import { useRace, RACE_STATES } from '../context/RaceContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import './AdminPage.css';
import { v4 as uuidv4 } from 'uuid';
import * as model from "../model"
import * as api from "../utils/graphql"
import {
  debounce,
  useEnsuredLiveConnection,
  useSubscriptionErrorHandler,
} from "../utils";
import "./AdminModernPage.css"

const AdminModernPage = () => {
  const { rowingData, resetRowingData, updateRowingData, updatePlayerData } = useRowingData();
  const { raceState, raceConfig, updateRaceConfig, startCountdown, cancelRace, currentWorkoutId, setWorkoutId, setDistanceGoal, distanceGoal } = useRace();
  const simulationIntervalRef = useRef(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedDistance, setSelectedDistance] = useState(100); // Default to 100m
  const [searchTerm, setSearchTerm] = useState("");
  const [allPlayers, setAllPlayers] = useState({});
  const [playersPerPage, setPlayersPerPage] = useState(6); // Default to showing 6 players at a time
  const [currentPage, setCurrentPage] = useState(1); // Track current page for pagination
  const [raceSettings, setRaceSettings] = useState({
    distance: 100, // Default to 100m
    rower1: null,
    rower2: null,
    isRaceActive: false,
    isSimulating: false
  });

  const [reconnectCount, setReconnectCount] = useState(0);
  const reconnect = useCallback(
    debounce(() => setReconnectCount((state) => state + 1)),
    []
  );

  useEnsuredLiveConnection();

  useEffect(() => {
    let cancelled = false;
    let nextPageToken = undefined;
    let allPlayersQueried = {};
    async function fetchPlayers() {
      do {
        const result = await api.fetchAllPlayers(nextPageToken);
        nextPageToken = result.nextPageToken ?? undefined;
        if (!cancelled) {
          const playersOnPage = result.players.reduce(
            (acc, player) => Object.assign(acc, { [player.id]: player }),
            {}
          );
          allPlayersQueried = { ...allPlayersQueried, ...playersOnPage };

          setAllPlayers(allPlayersQueried);
        }
      } while (!cancelled && nextPageToken);
    }
    fetchPlayers().catch((err) => {
      cancelled = true;
      // toast.error(
      //   <div>{err.message ?? err.errors?.[0]?.message ?? `${err}`}</div>
      // );
      console.error(err);
    });
    return () => {
      cancelled = true;
    };
  }, [reconnectCount]);

  // Sync local race settings with race context
  useEffect(() => {
    setRaceSettings(prev => ({
      ...prev,
      isRaceActive: raceState === RACE_STATES.RACING || raceState === RACE_STATES.COUNTDOWN
    }));
  }, [raceState]);

  // Removed problematic initialization that was resetting distanceGoal on every navigation
  // distanceGoal should only be set when user explicitly changes distance in admin panel

  // Filter players based on search term
  const filteredPlayers = Object.values(allPlayers).filter((player) =>
    player.nickName.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  // Reset to first page when search term changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // Calculate pagination variables
  const totalPages = Math.ceil(filteredPlayers.length / playersPerPage);
  const indexOfLastPlayer = currentPage * playersPerPage;
  const indexOfFirstPlayer = indexOfLastPlayer - playersPerPage;
  const currentPlayers = filteredPlayers.slice(indexOfFirstPlayer, indexOfLastPlayer);

  // Handle distance change
  const handleDistanceChange = (distance) => {
    setSelectedDistance(distance);
    setRaceSettings(prev => ({
      ...prev,
      distance
    }));

    // Update global distance goal - single source of truth
    setDistanceGoal(distance);

    // Update race context
    updateRaceConfig({
      distance: distance
    });
  };

  // Handle rower assignment
  const assignRower = (player, position) => {
    // Check if player is already assigned to the other position
    if (
      (position === 1 && raceSettings.rower2?.id === player.id) ||
      (position === 2 && raceSettings.rower1?.id === player.id)
    ) {
      alert(`${player.nickName} is already assigned to another position`);
      return;
    }

    setRaceSettings(prev => ({
      ...prev,
      ...(position === 1 ? { rower1: player } : { rower2: player }),
    }));

    // Update race players in context
    const updatedPlayers = [...raceConfig.participants];
    updatedPlayers[position - 1] = {
      id: position,
      name: player.nickName,
      color: position === 1 ? "gold" : "cyan"
    };

    updateRaceConfig({
      participants: updatedPlayers
    });
  };

  // Handle removing a rower
  const removeRower = (position) => {
    setRaceSettings(prev => ({
      ...prev,
      ...(position === 1 ? { rower1: null } : { rower2: null }),
    }));
  };

  // Handle starting the race
  const handleStartRace = async () => {
    // Validate that both rowers are assigned
    if (!raceSettings.rower1 || !raceSettings.rower2) {
      alert("Both rowers must be assigned before starting");
      return;
    }

    try {
      setIsLoading(true);
      const workoutId = uuidv4();

      console.log(raceSettings);

      // Set the workout ID in the race context
      setWorkoutId(workoutId);

      // Prepare the workout data - use the selected distance
      const workoutData = {
        // workout_id: workoutId,
        distance: raceSettings.distance, // Use the user-selected distance
        workout_id: workoutId,
        player1Id: raceSettings.rower1.id,
        player2Id: raceSettings.rower2.id
        // type: 'fixed_distance'
      };

      console.log('Sending workout data to backend:', workoutData);

      // Send the workout data to the backend
      // await axios.post('https://192.168.100.158:8000/admin/start-workout', workoutData);
      await axios.post('https://d3gepkz2xgv7iw.cloudfront.net/admin/start-workout', workoutData);

      setRaceSettings(prev => ({
        ...prev,
        isRaceActive: true,
      }));

      // Start the race in the race context
      startCountdown(5);

      alert(`Started ${raceSettings.distance}m race between ${raceSettings.rower1.nickName} and ${raceSettings.rower2.nickName}`);
    } catch (error) {
      console.error('Error starting workout:', error);
      console.error('Error details:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      alert(`Failed to start workout: ${error.response?.status ? `HTTP ${error.response.status}` : error.message}. Please try again.`);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle toggling simulation mode
  const handleToggleSimulation = () => {
    if (raceSettings.isSimulating) {
      // Stop simulation
      stopSimulation();
    } else {
      // Start simulation
      startSimulation();
    }
  };

  // Start simulation with random data
  const startSimulation = () => {
    // First, make sure no real race is active
    if (raceState !== RACE_STATES.IDLE) {
      cancelRace();
    }

    // Reset any existing rowing data
    resetRowingData();

    // Generate a simulation workout ID
    const simulationWorkoutId = `sim_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

    // Set the workout ID in the race context
    setWorkoutId(simulationWorkoutId);

    // Set up virtual rowers if none are assigned
    const virtual1 = raceSettings.rower1 || { id: "sim1", nickName: "SimRower1", email: "sim1@example.com" };
    const virtual2 = raceSettings.rower2 || { id: "sim2", nickName: "SimRower2", email: "sim2@example.com" };

    setRaceSettings(prev => ({
      ...prev,
      isSimulating: true,
      rower1: virtual1,
      rower2: virtual2
    }));

    // Set distance goal in local state only
    // The actual distance goal will come from the websocket

    // Update race config with simulation players
    updateRaceConfig({
      distance: raceSettings.distance,
      participants: [
        { id: 1, playerId: raceSettings.rower1.id, name: virtual1.nickName, color: "blue" },
        { id: 2, playerId: raceSettings.rower2.id, name: virtual2.nickName, color: "red" }
      ]
    });

    // Start the race in context
    startCountdown(5);

    // Start generating simulation data
    let simulationTime = 0;
    let simulationDistance1 = 0;
    let simulationDistance2 = 0;

    simulationIntervalRef.current = setInterval(() => {
      simulationTime += 0.5;

      // Calculate slightly different speeds for each rower
      const speed1 = 7 + Math.sin(simulationTime * 0.3) * 2; // m/s
      const speed2 = 6.8 + Math.cos(simulationTime * 0.4) * 2.2; // m/s

      simulationDistance1 += speed1 * 0.5; // distance = speed * time
      simulationDistance2 += speed2 * 0.5;

      // Generate random stroke rates and power in a realistic range
      const strokeRate1 = 25 + Math.floor(Math.sin(simulationTime * 0.5) * 5);
      const strokeRate2 = 26 + Math.floor(Math.cos(simulationTime * 0.6) * 4);

      const power1 = 180 + Math.floor(Math.sin(simulationTime * 0.7) * 40);
      const power2 = 170 + Math.floor(Math.cos(simulationTime * 0.8) * 45);

      // Calculate pace (split time) in seconds
      const pace1 = 500 / speed1; // seconds per 500m
      const pace2 = 500 / speed2;

      // Generate random force curve with a realistic shape
      const generateForceCurve = () => {
        const points = 20;
        const curve = [];
        for (let i = 0; i < points; i++) {
          const x = i / points;
          // Simulate a typical rowing force curve shape
          const value = x < 0.3 ? x * 3.33 : Math.pow(1 - ((x - 0.3) / 0.7), 1.5);
          curve.push(Math.floor(value * 150 * (0.9 + Math.random() * 0.2)));
        }
        return curve;
      };

      // Update player data with simulated values including the workout_id
      updatePlayerData(1, {
        time: simulationTime,
        distance: Math.min(simulationDistance1, raceSettings.distance),
        strokePerMinute: strokeRate1,
        powerWatts: power1,
        pace500m: pace1,
        calories: Math.floor(simulationTime * power1 / 400),
        forceCurve: generateForceCurve(),
        distance_goal: raceSettings.distance, // Simulation includes distance_goal
        standby: false, // Simulation not in standby mode
        workout_id: currentWorkoutId,
        player_id: 1
      });

      updatePlayerData(2, {
        time: simulationTime,
        distance: Math.min(simulationDistance2, raceSettings.distance),
        strokePerMinute: strokeRate2,
        powerWatts: power2,
        pace500m: pace2,
        calories: Math.floor(simulationTime * power2 / 400),
        forceCurve: generateForceCurve(),
        distance_goal: raceSettings.distance, // Simulation includes distance_goal
        standby: false, // Simulation not in standby mode
        workout_id: currentWorkoutId,
        player_id: 2
      });

      // Stop simulation if both rowers have reached the goal
      if (simulationDistance1 >= raceSettings.distance && simulationDistance2 >= raceSettings.distance) {
        // Let the results show for a couple seconds before stopping
        setTimeout(() => {
          // Don't stop if the user has already stopped manually
          if (raceSettings.isSimulating) {
            stopSimulation();
          }
        }, 5000);
      }
    }, 500); // Update every 500ms for smooth simulation
  };

  // Stop simulation
  const stopSimulation = () => {
    // Clear the simulation interval
    if (simulationIntervalRef.current) {
      clearInterval(simulationIntervalRef.current);
      simulationIntervalRef.current = null;
    }

    // Reset race state
    cancelRace();
    resetRowingData();

    // Update local state
    setRaceSettings(prev => ({
      ...prev,
      isSimulating: false
    }));
  };

  // Clean up interval on component unmount
  useEffect(() => {
    return () => {
      if (simulationIntervalRef.current) {
        clearInterval(simulationIntervalRef.current);
      }
    };
  }, []);

  // Handle resetting the race
  const handleResetRace = () => {
    resetRowingData();
    setRaceSettings({
      distance: 100, // Reset to default 100m
      rower1: null,
      rower2: null,
      isRaceActive: false,
      isSimulating: false
    });
    setSelectedDistance(100);

    // Reset global distance goal to default
    setDistanceGoal(100);

    // Stop any ongoing simulation
    if (simulationIntervalRef.current) {
      clearInterval(simulationIntervalRef.current);
      simulationIntervalRef.current = null;
    }

    // Reset race in context
    cancelRace();

    // Reset workout ID by setting it to null
    setWorkoutId(null);

    // Reset race config to defaults
    updateRaceConfig({
      distance: 100,
      participants: [
        { id: 1, name: "Rower 1", color: "blue" },
        { id: 2, name: "Rower 2", color: "red" }
      ]
    });
  };

  return (
    <div className="admin-modern-container">
      <main className="admin-main">
        <h1 className="page-title">Admin Portal</h1>
        <div className="admin-grid">
          {/* Row 1 - Race Configuration and Rower Assignment */}
          <div className="row-one">
            <div className="admin-card">
              <div className="card-header">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="card-icon blue">
                  <path d="M2 22h20"></path>
                  <path d="M20 15v7"></path>
                  <path d="M2 15v7"></path>
                  <path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"></path>
                  <path d="M12 4v5"></path>
                  <path d="M12 15v7"></path>
                </svg>
                <h2 className="card-title">Race Configuration</h2>
              </div>

              <div className="distance-selector">
                <p className="distance-label">Select race distance:</p>
                <div className="distance-options">
                  <button
                    onClick={() => handleDistanceChange(100)}
                    className={`distance-option ${selectedDistance === 100 ? 'selected' : ''}`}
                  >
                    100m
                  </button>
                  <button
                    onClick={() => handleDistanceChange(200)}
                    className={`distance-option ${selectedDistance === 200 ? 'selected' : ''}`}
                  >
                    200m
                  </button>
                  <button
                    onClick={() => handleDistanceChange(500)}
                    className={`distance-option ${selectedDistance === 500 ? 'selected' : ''}`}
                  >
                    500m
                  </button>
                </div>
              </div>

              <div className="current-distance">
                <span className="distance-label">Current Distance:</span>
                <span className="distance-value">{raceSettings.distance}m</span>
              </div>
            </div>

            <div className="admin-card">
              <div className="card-header">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="card-icon green">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                </svg>
                <h2 className="card-title">Rower Assignment</h2>
              </div>

              <div className="rower-assignments">
                <div className="rower-slot">
                  <div className="rower-header">
                    <span className="rower-number blue">1</span>
                    <h3 className="rower-title">Rower 1</h3>
                  </div>

                  {raceSettings.rower1 ? (
                    <div className="assigned-rower-column">
                      <div className="rower-info">
                        <p className="rower-name" title={raceSettings.rower1.nickName}>
                          {raceSettings.rower1.nickName.length > 16 
                            ? raceSettings.rower1.nickName.substring(0, 16) + "..."
                            : raceSettings.rower1.nickName
                          }
                        </p>
                      </div>
                      <button
                        onClick={() => removeRower(1)}
                        className="remove-button"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="remove-icon">
                          <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                          <circle cx="8.5" cy="7" r="4"></circle>
                          <line x1="18" y1="8" x2="23" y2="13"></line>
                          <line x1="23" y1="8" x2="18" y2="13"></line>
                        </svg>
                        Remove
                      </button>
                    </div>
                  ) : (
                    <p className="no-rower">No rower assigned</p>
                  )}
                </div>

                <div className="rower-slot">
                  <div className="rower-header">
                    <span className="rower-number red">2</span>
                    <h3 className="rower-title">Rower 2</h3>
                  </div>

                  {raceSettings.rower2 ? (
                    <div className="assigned-rower-column">
                      <div className="rower-info">
                        <p className="rower-name" title={raceSettings.rower2.nickName}>
                          {raceSettings.rower2.nickName.length > 16 
                            ? raceSettings.rower2.nickName.substring(0, 16) + "..."
                            : raceSettings.rower2.nickName
                          }
                        </p>
                      </div>
                      <button
                        onClick={() => removeRower(2)}
                        className="remove-button"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="remove-icon">
                          <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                          <circle cx="8.5" cy="7" r="4"></circle>
                          <line x1="18" y1="8" x2="23" y2="13"></line>
                          <line x1="23" y1="8" x2="18" y2="13"></line>
                        </svg>
                        Remove
                      </button>
                    </div>
                  ) : (
                    <p className="no-rower">No rower assigned</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Row 2 - Players Table */}
          <div className="row-two">
            <div className="admin-card players-card">
              <div className="card-header">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="card-icon green">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                </svg>
                <h2 className="card-title">Players</h2>
              </div>

              <div className="search-container">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="search-icon">
                  <circle cx="11" cy="11" r="8"></circle>
                  <path d="m21 21-4.3-4.3"></path>
                </svg>
                <input
                  type="text"
                  placeholder="Search players by nickName..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
              </div>

              <div className="players-list">
                {filteredPlayers.length > 0 ? (
                  <>
                    <table className="players-table">
                      <thead>
                        <tr>
                          <th>Nick-name</th>
                          <th style={{ width: '40%' }}>Actions</th>
                          <th>ID</th>
                        </tr>
                      </thead>
                      <tbody>
                        {currentPlayers.map((player) => (
                          <tr key={player.id}>
                            <td className="player-name" title={player.nickName}>
                              {player.nickName.length > 16 
                                ? player.nickName.substring(0, 16) + "..."
                                : player.nickName
                              }
                            </td>
                            <td className="player-actions">
                              <div className="player-actions-container">
                                <button
                                  onClick={() => assignRower(player, 1)}
                                  className="assign-button assign-button-1"
                                  disabled={raceSettings.rower1?.id === player.id}
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="assign-icon">
                                    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                                    <circle cx="8.5" cy="7" r="4"></circle>
                                    <polyline points="17 11 19 13 23 9"></polyline>
                                  </svg>
                                  Rower 1
                                </button>
                                <button
                                  onClick={() => assignRower(player, 2)}
                                  className="assign-button assign-button-2"
                                  disabled={raceSettings.rower2?.id === player.id}
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="assign-icon">
                                    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                                    <circle cx="8.5" cy="7" r="4"></circle>
                                    <polyline points="17 11 19 13 23 9"></polyline>
                                  </svg>
                                  Rower 2
                                </button>
                              </div>
                            </td>
                            <td className="player-id">{"..." + player.id.slice(-6)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    
                    {/* Pagination controls */}
                    <div className="pagination-controls">
                      <div className="pagination-info">
                        Showing {currentPlayers.length} of {filteredPlayers.length} players
                      </div>
                      
                      <div className="page-buttons">
                        <button 
                          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                          disabled={currentPage === 1}
                          className="page-button"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="pagination-icon">
                            <polyline points="15 18 9 12 15 6"></polyline>
                          </svg>
                        </button>
                        
                        <span className="page-indicator">
                          Page {currentPage} of {totalPages || 1}
                        </span>
                        
                        <button 
                          onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                          disabled={currentPage === totalPages || totalPages === 0}
                          className="page-button"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="pagination-icon">
                            <polyline points="9 18 15 12 9 6"></polyline>
                          </svg>
                        </button>
                      </div>
                      
                      <div className="players-per-page">
                        <label htmlFor="playersPerPage">Show</label>
                        <select 
                          id="playersPerPage" 
                          value={playersPerPage}
                          onChange={(e) => {
                            setPlayersPerPage(Number(e.target.value));
                            setCurrentPage(1); // Reset to first page when changing items per page
                          }}
                          className="players-select"
                        >
                          <option value={4}>4</option>
                          <option value={6}>6</option>
                          <option value={8}>8</option>
                          <option value={10}>10</option>
                          <option value={20}>20</option>
                        </select>
                        <span>players</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="no-players">No players found matching "{searchTerm}"</div>
                )}
              </div>
            </div>
          </div>

          {/* Row 3 - Race Actions */}
          <div className="row-three">
            <div className="admin-card">
              <div className="card-header">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="card-icon amber">
                  <circle cx="12" cy="12" r="10"></circle>
                  <path d="M10 8l6 4-6 4V8z"></path>
                </svg>
                <h2 className="card-title">Race Actions</h2>
              </div>

              <div className="race-buttons">
                <button
                  onClick={handleStartRace}
                  className="start-button"
                  disabled={isLoading || raceSettings.isRaceActive || !raceSettings.rower1 || !raceSettings.rower2 || raceSettings.isSimulating}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="action-icon">
                    <polygon points="5 3 19 12 5 21 5 3"></polygon>
                  </svg>
                  {isLoading ? 'Starting...' : 'Start Race'}
                </button>
                <button
                  onClick={handleResetRace}
                  className="reset-button"
                  disabled={raceSettings.isSimulating}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="action-icon">
                    <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>
                    <path d="M3 3v5h5"></path>
                    <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"></path>
                    <path d="M16 16h5v5"></path>
                  </svg>
                  Reset Race
                </button>
              </div>

              <div className="race-status">
                <h3 className="status-title">Race Status</h3>
                <div className="status-details">
                  <div className="status-item">
                    <span className="status-label">Distance:</span>
                    <span className="status-value">{raceSettings.distance}m</span>
                  </div>
                  <div className="status-item">
                    <span className="status-label">Rower 1:</span>
                    <span className="status-value" title={raceSettings.rower1 ? raceSettings.rower1.nickName : ''}>
                      {raceSettings.rower1 
                        ? (raceSettings.rower1.nickName.length > 16 
                            ? raceSettings.rower1.nickName.substring(0, 16) + "..." 
                            : raceSettings.rower1.nickName)
                        : 'Not assigned'}
                    </span>
                  </div>
                  <div className="status-item">
                    <span className="status-label">Rower 2:</span>
                    <span className="status-value" title={raceSettings.rower2 ? raceSettings.rower2.nickName : ''}>
                      {raceSettings.rower2 
                        ? (raceSettings.rower2.nickName.length > 16 
                            ? raceSettings.rower2.nickName.substring(0, 16) + "..." 
                            : raceSettings.rower2.nickName)
                        : 'Not assigned'}
                    </span>
                  </div>
                  <div className="status-item">
                    <span className="status-label">Race Active:</span>
                    <span className={`status-value ${raceSettings.isRaceActive ? 'active' : 'inactive'}`}>
                      {raceSettings.isRaceActive ? 'Yes' : 'No'}
                    </span>
                  </div>
                  <div className="status-item">
                    <span className="status-label">Workout ID:</span>
                    <span className="status-value" title={currentWorkoutId || 'No active workout'}>
                      {currentWorkoutId
                        ? `${currentWorkoutId.substring(0, 10)}...`
                        : 'None'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminModernPage;