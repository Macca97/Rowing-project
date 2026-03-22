import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRowingData } from './RowingDataContext';

const RaceContext = createContext();

export const RACE_STATES = {
  IDLE: 'idle',          // No race in progress
  STANDBY: 'standby',    // Race has started but waiting for rowers
  COUNTDOWN: 'countdown', // Countdown to race start
  RACING: 'racing',      // Race in progress
  FINISHED: 'finished',  // Race has finished
  PAUSED: 'paused'       // Race temporarily paused
};

export const useRace = () => {
  const context = useContext(RaceContext);
  if (!context) {
    throw new Error('useRace must be used within a RaceProvider');
  }
  return context;
};

// Helper function to generate unique workout IDs
const generateWorkoutId = () => {
  return `workout_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
};

export const RaceProvider = ({ children }) => {
  // Current race state
  const [raceState, setRaceStateInternal] = useState(RACE_STATES.IDLE);
  
  // Current workout ID for tracking and message filtering
  const [currentWorkoutId, setCurrentWorkoutIdState] = useState(null);
  
  // Initial distance goal - used only for admin setup, 
  // actual distance goal will come from WebSocket
  const [distanceGoal, setDistanceGoalState] = useState(100);
  
  // Simple setter for distance goal without localStorage
  const setDistanceGoal = (newDistance) => {
    setDistanceGoalState(newDistance);
  };
  
  // Simple setter for workout ID without localStorage
  const setWorkoutId = (id) => {
    setCurrentWorkoutIdState(id);
  };
  
  // Race configuration
  const [raceConfig, setRaceConfig] = useState({
    distance: 100, // Default 100m race
    participants: [
      { id: 1, playerId: null, name: "Rower 1", color: "blue" },
      { id: 2, playerId: null, name: "Rower 2", color: "red" }
    ]
  });
  
  // Countdown timer
  const [countdown, setCountdown] = useState(5);
  
  // Race results
  const [raceResults, setRaceResults] = useState({
    winner: null,
    finishers: [],
    startTime: null,
    endTime: null
  });

  // Track individual player finish status
  const [playerFinishStatus, setPlayerFinishStatus] = useState({
    1: false,
    2: false
  });

  // Access rowing data
  const { playersData, resetPlayerData, resetAllRowingData } = useRowingData();
  
  // Simple setter for race state
  const setRaceState = (state) => {
    setRaceStateInternal(state);
  };
  
  // Handle countdown logic
  useEffect(() => {
    let timer;
    
    if (raceState === RACE_STATES.COUNTDOWN && countdown > 0) {
      timer = setTimeout(() => {
        setCountdown(prev => prev - 1);
      }, 1000);
    } else if (raceState === RACE_STATES.COUNTDOWN && countdown === 0) {
      // Start race when countdown reaches zero
      startRace();
    }
    
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [raceState, countdown]);
  
  // Track race completion and handle result uploads
  useEffect(() => {
    // console.log(raceState)
    // console.log("race complete");

    // if (raceState !== RACE_STATES.RACING) return;
    
    // console.log("race complete1");

    // Check if workoutId exists before processing
    // if (!currentWorkoutId) {
    //   console.warn('No current workout ID is set - race results cannot be saved to the server');
    // }
    
    // console.log("race complete2");

    // Check individual player finishes and update finish status
    raceConfig.participants.forEach(participant => {
      
      const playerData = playersData[participant.id];
      // console.log(playerData);
      // Use player-specific distance goal from websocket if available
      const playerDistanceGoal = playerData?.distance_goal || distanceGoal;
      const hasFinished = [10, 11, 12].includes(playerData.workoutstatus)

      // console.log(hasFinished, !playerFinishStatus[participant.id])
      //  == "Workout terminate" || playerData?.workoutstatus == "Workout end" || playerData?.workoutstatus == "Workout logged"
      // const hasFinished = playerData && (playerData.distance === 0 || playerData.distance <= 0);
      // console.log("hasfinished: ",hasFinished);
      // console.log("playerfinishtatus: ", playerFinishStatus);
      // If player has finished and wasn't marked as finished before
      if (hasFinished && !playerFinishStatus[participant.id] ) {
        setPlayerFinishStatus(prev => ({
          ...prev,
          [participant.id]: true
        }));
      }
    });

    // Check if any rower has completed the race
    const finishedParticipants = raceConfig.participants
      .filter(participant => {
        const playerData = playersData[participant.id];
        // Use player-specific distance goal from websocket if available
        const playerDistanceGoal = playerData?.distance_goal || distanceGoal;
        return playerData && (playerData.distance === 0 || playerData.distance <= 0);
      })
      .map(participant => ({
        id: participant.id,
        name: participant.name,
        finishTime: new Date(),
        distance: playersData[participant.id].distance
      }));
    

    if (finishedParticipants.length > 0 && !raceResults.winner) {
      // Get the first finisher as the winner
      const winner = finishedParticipants[0];
      
      setRaceResults(prev => ({
        ...prev,
        winner: winner,
        finishers: [...finishedParticipants],
        endTime: new Date()
      }));
      
      setRaceState(RACE_STATES.FINISHED);
    }


  }, [playersData, raceConfig, raceState, raceResults, playerFinishStatus, distanceGoal]);
  
  // Reset workout data - called when starting new workout or cleaning up
  const resetForNewWorkout = () => {
    // Reset all player data
    resetAllRowingData();
    
    // Reset race results
    setRaceResults({
      winner: null,
      finishers: [],
      startTime: null,
      endTime: null
    });

    // Reset player finish status
    setPlayerFinishStatus({
      1: false,
      2: false
    });
    
    // Reset countdown
    setCountdown(5);
    
    // Set race to idle state
    setRaceState(RACE_STATES.IDLE);
  };

  // Start countdown to race
  const startCountdown = (seconds = 5) => {
    // DO NOT generate a new workout ID here
    // The workout ID should already be set by AdminModernPage before calling this function
    // This preserves the workout ID that was sent to the backend via POST request
    
    // Reset for new workout
    resetForNewWorkout();
    
    // Set countdown and state
    setCountdown(seconds);
    setRaceState(RACE_STATES.COUNTDOWN);
  };
  
  // Start the race
  const startRace = () => {
    setRaceState(RACE_STATES.RACING);
    setRaceResults(prev => ({
      ...prev,
      startTime: new Date()
    }));
  };
  
  // Set race to standby mode - new state for when backend has 'standby' flag
  const setStandbyMode = () => {
    setRaceState(RACE_STATES.STANDBY);
  };
  
  // Pause race
  const pauseRace = () => {
    setRaceState(RACE_STATES.PAUSED);
  };
  
  // Resume race
  const resumeRace = () => {
    setRaceState(RACE_STATES.RACING);
  };
  
  // Cancel the race
  const cancelRace = () => {
    // Reset race state
    setRaceState(RACE_STATES.IDLE);
    
    // Reset player data 
    raceConfig.participants.forEach(participant => {
      resetPlayerData(participant.id);
    });
    
    // Keep the workout ID (don't generate a new one)
  };
  
  // Update race configuration
  const updateRaceConfig = (config) => {
    setRaceConfig(prev => ({
      ...prev,
      ...config
    }));
  };
  
  
  // Validate if a workout ID matches the current one
  const isCurrentWorkout = (workoutId) => {
    // If we don't have a current workout ID yet, accept any
    if (!currentWorkoutId) return true;
    
    // Otherwise, it must match exactly
    return currentWorkoutId === workoutId;
  };
  
  return (
    <RaceContext.Provider value={{
      raceState,
      raceConfig,
      countdown,
      raceResults,
      currentWorkoutId,
      playerFinishStatus,
      distanceGoal,
      setDistanceGoal,
      startCountdown,
      startRace,
      pauseRace,
      resumeRace,
      cancelRace,
      updateRaceConfig,
      setWorkoutId,
      isCurrentWorkout,
      resetForNewWorkout,
      setStandbyMode
    }}>
      {children}
    </RaceContext.Provider>
  );
};