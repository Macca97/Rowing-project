import React, { createContext, useContext, useState } from 'react';

const RowingDataContext = createContext();

export const useRowingData = (playerId) => {
  const context = useContext(RowingDataContext);
  if (!context) {
    throw new Error('useRowingData must be used within a RowingDataProvider');
  }

  // If a playerId is provided, return only that player's data
  if (playerId) {
    return {
      rowingData: context.playersData[playerId] || context.defaultRowingData,
      updateRowingData: (data) => context.updatePlayerData(playerId, data),
      resetRowingData: () => context.resetPlayerData(playerId)
    };
  }

  // Otherwise return all data
  return context;
};

const defaultRowingData = {
  time: 0,
  distance: 0,
  strokePerMinute: 0,
  powerWatts: 0,
  pace500m: 0,
  calories: 0,
  forceCurve: [],
  workout_id: null,
  distance_goal: 100, // Default distance goal now included here
  workoutstatus: null,
  standby: true, // Add standby flag with default true
  player_id: 1
};

export const RowingDataProvider = ({ children }) => {
  // Global rowing data (for backward compatibility)
  const [rowingData, setRowingData] = useState({...defaultRowingData});

  // Data for individual players (indexed by player_id)
  const [playersData, setPlayersData] = useState({
    1: {...defaultRowingData, player_id: 1},
    2: {...defaultRowingData, player_id: 2}
  });

  const updateRowingData = (data) => {
    setRowingData(data);

    // Also update the player-specific data
    const playerId = data.player_id || 1;
    updatePlayerData(playerId, data);
  };

  const updatePlayerData = (playerId, data) => {
    // Update player-specific data
    setPlayersData(prev => ({
      ...prev,
      [playerId]: {
        ...prev[playerId],
        ...data
      }
    }));
    
    // Also update the global rowing data if this is player 1 (for backward compatibility)
    // if (playerId === 1) {
    //   setRowingData(prevData => ({
    //     ...prevData,
    //     ...data
    //   }));
    // }
  };

  const resetRowingData = () => {
    setRowingData({...defaultRowingData});
  };

  const resetPlayerData = (playerId) => {
    setPlayersData(prev => ({
      ...prev,
      [playerId]: {...defaultRowingData, player_id: playerId}
    }));
  };

  // Reset all rowing data for all players
  const resetAllRowingData = () => {
    // Reset global rowing data
    resetRowingData();
    
    // Reset data for all players
    const allPlayerIds = Object.keys(playersData);
    allPlayerIds.forEach(playerId => {
      resetPlayerData(Number(playerId));
    });
  };

  return (
    <RowingDataContext.Provider value={{
      rowingData,
      updateRowingData,
      resetRowingData,
      playersData,
      updatePlayerData,
      resetPlayerData,
      resetAllRowingData,
      defaultRowingData
    }}>
      {children}
    </RowingDataContext.Provider>
  );
};