import React, { useEffect, useRef, useState } from 'react';
import { useRowingData } from './context/RowingDataContext';
import { useRace, RACE_STATES } from './context/RaceContext';

// WebSocket endpoint - single production endpoint
const WS_ENDPOINT = import.meta.env.VITE_WEBSOCKET_ENDPOINT || '';
// Alternate endpoint for testing
const WS_ENDPOINT_ALT = import.meta.env.VITE_WEBSOCKET_ENDPOINT_ALT || '';
// Local development endpoint
const WS_ENDPOINT_LOCAL = 'ws://localhost:8765';

// Connection status codes
const CONNECTION_STATUS = {
  CONNECTING: 'connecting',
  OPEN: 'open',
  CLOSING: 'closing',
  CLOSED: 'closed',
  ERROR: 'error',
};

// Global WebSocket instance counter to verify no duplicate connections
let wsInstanceCounter = 0;

const WebSocketHandler = () => {
  // Single WebSocket connection
  const ws = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  
  const { raceState, setStandbyMode, raceConfig, updateRaceConfig } = useRace();
  const { updatePlayerData } = useRowingData();
  const [connected, setConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState(CONNECTION_STATUS.CLOSED);
  const [currentEndpoint, setCurrentEndpoint] = useState(WS_ENDPOINT);
  const instanceId = useRef(`ws_${Date.now()}_${wsInstanceCounter++}`);

  // Network check to help diagnose connectivity issues
  const checkNetwork = async () => {
    try {
      await fetch('https://www.google.com/generate_204', { 
        mode: 'no-cors',
        cache: 'no-cache'
      });
      return true;
    } catch (error) {
      console.error('Network check failed:', error);
      return false;
    }
  };

  // Connect to WebSocket
  const connect = async () => {
    // Skip if already connected
    if (ws.current && ws.current.readyState !== WebSocket.CLOSED) {
      return;
    }
    
    // Update connection status
    setConnectionStatus(CONNECTION_STATUS.CONNECTING);
    
    // Clean up any previous connection
    if (ws.current) {
      try {
        ws.current.close();
      } catch (e) {
        // Ignore errors from closing
      }
    }
    
    // Create new WebSocket connection with timeout
    try {
      console.log(`Creating new WebSocket connection to ${currentEndpoint}`);
      
      // Create new WebSocket
      ws.current = new WebSocket(currentEndpoint);
      
      // Set a connection timeout
      const connectionTimeout = setTimeout(() => {
        if (ws.current && ws.current.readyState !== WebSocket.OPEN) {
          console.error('WebSocket connection timeout after 10s');
          
          setConnectionStatus(CONNECTION_STATUS.ERROR);
          
          try {
            ws.current.close();
          } catch (e) {
            // Ignore
          }
          
          // Schedule reconnection
          if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current);
          }
          
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, 5000);
        }
      }, 10000);
      
      // Connection established handler
      ws.current.onopen = () => {
        // Clear connection timeout
        clearTimeout(connectionTimeout);
        console.log('WebSocket connection established');
        setConnected(true);
        setConnectionStatus(CONNECTION_STATUS.OPEN);
      };

      // Message received handler
      ws.current.onmessage = (event) => {
        try {
          // Skip empty messages
          if (!event.data || event.data.length === 0) {
            return;
          }
          
          // Parse the JSON
          const data = JSON.parse(event.data);
          
          // Extract player_id if available
          let playerIdRaw = data.player_id;
          let playerIdName = data.player_id_name;
          
          if (playerIdName === "Player 1") {
            updateRaceConfig({
              participants: [
                {id: 1, playerId: playerIdRaw, name: null, color: "blue"},
                raceConfig.participants[1]
              ]
            });
          } else if (playerIdName == "Player 2") {
            updateRaceConfig({
              participants: [
                raceConfig.participants[0],
                {id: 2, playerId: playerIdRaw, name: null, color: "blue"}
              ]
            });
          }
          
          // Convert Player_1/Player_2 format to numeric player ID
          let playerId;
          if (typeof playerIdName === 'string') {
            if (playerIdName === "Player 1") {
              playerId = 1;
            } else if (playerIdName === "Player 2") {
              playerId = 2;
            } else {
              // If it's some other string format, default to 1
              playerId = 1;
              console.warn(`Unknown player_id format: ${playerIdRaw}, defaulting to player 1`);
            }
          } else if (typeof playerIdRaw === 'number') {
            // If it's already a number, use it directly
            playerId = playerIdName;
          } else {
            // Handle undefined, null, or other types
            playerId = 1;
          }
          
          // Format the data for our RowingDataContext
          const formattedData = {
            time: data.time,
            distance: Math.round(Number(data.distance) || 0),
            strokePerMinute: data.stroke_rate,
            powerWatts: data.power,
            pace500m: data.pace,
            calories: data.calories,
            forceCurve: data.power_curve ? data.power_curve.split(',').map(Number) : [],
            distance_goal: Number(data.distance_goal) || 100,
            workout_id: data.workout_id,
            workoutstatus: data.workoutstatus ? data.workoutstatus : 0,
            standby: data.standby !== undefined ? data.standby : true,
            player_id: playerId,
            original_player_id: playerIdName
          };

          const messageWorkoutId = data.workout_id;
          
          // Update player data with websocket information
          updatePlayerData(playerId, formattedData);
          
          // Handle standby mode if flagged in the websocket message
          if (formattedData.standby && raceState !== RACE_STATES.STANDBY) {
            setStandbyMode();
          }
        } catch (error) {
          // Don't log JSON parsing errors for non-data messages
          if (error instanceof SyntaxError) {
            // The message is likely not JSON, which is fine in many cases
            return;
          }
          
          console.error('Error processing WebSocket message:', error);
        }
      };

      // Connection closing handler
      ws.current.onclose = (event) => {
        // Clear connection timeout if still active
        clearTimeout(connectionTimeout);
        
        // Only log disconnects if they weren't clean
        if (!event.wasClean) {
          console.warn(`WebSocket disconnected unexpectedly: ${event.code} ${event.reason || 'No reason provided'}`);
        }
        
        setConnected(false);
        setConnectionStatus(CONNECTION_STATUS.CLOSED);
        
        // Clear any existing reconnection timeout
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
        }
        
        // Attempt to reconnect after delay
        const delay = 2000;
        
        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, delay);
      };

      // Error handler
      ws.current.onerror = (error) => {
        console.error('WebSocket error:', error);
        setConnectionStatus(CONNECTION_STATUS.ERROR);
        // Don't automatically close - let the onclose handler deal with reconnection
      };
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      setConnectionStatus(CONNECTION_STATUS.ERROR);
      
      // Schedule reconnection
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      
      reconnectTimeoutRef.current = setTimeout(() => {
        connect();
      }, 5000);
    }
  };

  // Disconnect WebSocket
  const disconnect = () => {
    if (ws.current) {
      ws.current.close();
      ws.current = null;
      
      // Clear any reconnection timeout
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      
      setConnected(false);
      setConnectionStatus(CONNECTION_STATUS.CLOSED);
    }
  };

  useEffect(() => {
    console.log(`WebSocketHandler mounted`);
    
    // Connect on component mount
    connect();

    // Cleanup on component unmount
    return () => {
      console.log(`WebSocketHandler unmounting`);
      
      if (ws.current) {
        ws.current.close();
        ws.current = null;
      }
      
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };
  }, []);

  // Return null - no UI rendered
  return null;
};

export default WebSocketHandler;