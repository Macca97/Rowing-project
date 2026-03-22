import React, { useState, useEffect, useRef } from 'react';
import { useRowingData } from '../context/RowingDataContext';
import './BedrockCoach.css';
import playAudio from './Cartesia';


const workout_state = [
  "Waiting",
  "Workout row",
  "Countdown pause",
  "Interval rest",
  "Work time inverval",
  "Work distance interval",
  "Rest end time",
  "Rest end distance",
  "Time end rest",
  "Distance end rest",
  "Workout end",
  "Workout terminate",
  "Workout logged",
  "Workout rearm",
]

const BedrockCoach = ({ playerId }) => {
  // Get both player-specific data and access to all players' data
  const { rowingData } = useRowingData(playerId);
  const { playersData } = useRowingData(); // Access to all player data
  
  const [messages, setMessages] = useState([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [wordIndex, setWordIndex] = useState(0);
  const [words, setWords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastCoachInterval, setCoachInterval] = useState(0);
  
  // Track metrics history for both players
  const [player1Metrics, setPlayer1Metrics] = useState([]);
  const [player2Metrics, setPlayer2Metrics] = useState([]);
  
  // Get the right metrics array based on current player
  const previousMetrics = playerId === 1 ? player1Metrics : player2Metrics;
  const setPreviousMetrics = playerId === 1 ? setPlayer1Metrics : setPlayer2Metrics;
  
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [prevWorkoutStatus, setPrevWorkoutStatus] = useState(null);
  const [fontSize, setFontSize] = useState(30); // Default font size in pixels
  const wordIntervalRef = useRef(null);
  const messagesEndRef = useRef(null);

  // URL for your API Gateway endpoint that triggers the Bedrock Lambda
  const BEDROCK_API_URL = import.meta.env.VITE_BEDROCK_API_URL || '';

  // Effect to handle workout start/completion
  // useEffect(() => {
  //   // Extract workout status for easier reference
  //   const currentStatus = rowingData?.workoutstatus;
  //   console.log("Effect: CURRENT STATUS: " + currentStatus);
    
  //   // Skip if no rowing data yet
  //   if (!rowingData) return;
    
  //   // Check if workout has just started (changing from null/0 to active state)
  //   const workoutJustStarted = 
  //     (prevWorkoutStatus === null || prevWorkoutStatus === 0) && 
  //     currentStatus !== null && 
  //     currentStatus !== 0 && 
  //     ![10, 11, 12, 13].includes(currentStatus);
    
  //   // Check if workout is in progress (not in completed states)
  //   const workoutInProgress = 
  //     currentStatus !== null && 
  //     ![0, 10, 11, 12, 13].includes(currentStatus);
      
  //   // Check if workout just completed
  //   const workoutJustCompleted = 
  //     prevWorkoutStatus !== null && 
  //     ![10, 11, 12, 13].includes(prevWorkoutStatus) && 
  //     [10, 11, 12, 13].includes(currentStatus);
    
  //   // Log status changes for debugging
  //   if (prevWorkoutStatus !== currentStatus) {
  //     console.log(`Workout status changed: ${workout_state[prevWorkoutStatus]} -> ${workout_state[currentStatus]}`);
  //   }
    
  //   // Request coaching immediately when workout starts
  //   if (workoutJustStarted) {
  //     console.log('Workout started - requesting initial coaching');
  //     fetchCoachingText();
  //   }
    
  //   // Update the previous status
  //   setPrevWorkoutStatus(currentStatus);
    
  //   // Set up interval for periodic coaching only during active workouts
  //   let intervalId = null;
    
  //   if (workoutInProgress) {
  //     console.log('Workout in progress - setting up periodic coaching');
      
  //     const fetchDataPeriodically = () => {
  //       console.log(`${Date.now()}Periodic coaching request (workout status: ${workout_state[currentStatus]})`);
  //       fetchCoachingText();
  //     };
      
  //     // Call coach every 15 seconds during active workout
  //     intervalId = setInterval(fetchDataPeriodically, 3000);
  //   }
    
  //   // If workout just completed, fetch final coaching advice
  //   if (workoutJustCompleted) {
  //     console.log('Workout completed - requesting final coaching');
  //     fetchCoachingText();
  //   }
  //   console.log("Interval ID: " + intervalId);
  //   // Clean up interval when component unmounts or workout status changes
  //   return () => {
  //     if (intervalId) {
  //       clearInterval(intervalId);
  //     }
  //   };
  // }, [rowingData]);

  useEffect(() => {
      //Call bedrock
      const distTravelled = rowingData.distance_goal - rowingData.distance;

      // console.log("Bedrock Coach logs start........")
      

      // console.log("Bedrock Coach Current Status " + rowingData.workoutstatus);
      // console.log("Distance goal: " + rowingData.distance_goal);
      // console.log("Distance: " + rowingData.distance);
      // console.log("prevworkoutstatus: " + prevWorkoutStatus);
      // console.log("lastcoachinterval: " + lastCoachInterval);

      // console.log("Bedrock Coach logs END........")
      if (rowingData.workoutstatus === 1 && lastCoachInterval === 0 && prevWorkoutStatus === 0) { //tested working
        console.log("Starting workout - getting first coaching");
        setCoachInterval(1);
        fetchCoachingText();
      } else if ((distTravelled > rowingData.distance_goal/3) && lastCoachInterval === 1 && rowingData.workoutstatus === 1) { //tested working
        console.log("1/3 through workout - getting coaching");
        setCoachInterval(2);
        fetchCoachingText();
      } else if (distTravelled > 2*rowingData.distance_goal/3 && lastCoachInterval === 2 && rowingData.workoutstatus === 1) {
        console.log("2/3 through workout - getting coaching");
        setCoachInterval(3);
        fetchCoachingText();
      } else if (rowingData.distance === 0 && lastCoachInterval === 3 && rowingData.workoutstatus === 10 && prevWorkoutStatus === 1) {
        console.log('Workout completed - requesting final coaching');
        fetchCoachingText();
        setCoachInterval(0);
      }

      setPrevWorkoutStatus(rowingData.workoutstatus);

  }, [rowingData]);

  // Scroll to bottom of messages when new one arrives
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Word-by-word animation effect
  useEffect(() => {
    if (words.length > 0 && wordIndex < words.length) {
      // Clear existing interval if any
      if (wordIntervalRef.current) {
        clearInterval(wordIntervalRef.current);
      }

      // Set up new interval for word-by-word animation
      wordIntervalRef.current = setInterval(() => {
        if (wordIndex < words.length) {
          setCurrentMessage(words.slice(0, wordIndex + 1).join(' '));
          setWordIndex(prevIndex => prevIndex + 1);
        } else {
          // Clear interval when done displaying all words
          clearInterval(wordIntervalRef.current);
          
          // After a delay, add to message history and clear current message
          setTimeout(() => {
            setMessages(prev => [
              {
                id: Date.now(),
                text: words.join(' '),
                timestamp: Date.now()
              },
              ...prev.slice(0, 2) // Keep only 3 most recent messages
            ]);
            
            setCurrentMessage('');
            setWords([]);
            setWordIndex(0);
          }, 1000);
        }
      }, 100); // Adjust speed of word appearance
      
      return () => {
        if (wordIntervalRef.current) {
          clearInterval(wordIntervalRef.current);
        }
      };
    }
  }, [words, wordIndex]);

  const speakingCoach = async (text, playerId) => {
    if (!speechEnabled) return;
    // console.log("text for voice" + text);
    playAudio(text, playerId);

    // console.log("Speech synthesis disabled for local testing");
    // // Speech functionality disabled for now - will need to implement proper TTS
    // if ('speechSynthesis' in window) {
    //   const utterance = new SpeechSynthesisUtterance(text);
    //   window.speechSynthesis.speak(utterance);
    // }
  };

  const fetchCoachingText = async () => {
    if (loading) return;
    
    setLoading(true);
    setError(null);
    
    try {      
      // Create current metrics object for the current player
      // Convert numeric player ID to string format for API
      const playerIdStr = playerId === 1 ? "Player 1" : "Player 2";
      
      const currentMetrics = {
        strokeRate: rowingData.strokePerMinute,
        power: rowingData.powerWatts,
        split: rowingData.pace500m,
        distance: rowingData.distance,
        timestamp: new Date().toISOString(),
        workoutstatus: workout_state[rowingData.workoutstatus],
        player_id: playerIdStr // Use string format for API
      };
      
      // Create metrics objects for both players from current data
      const player1Data = playersData[1] || {};
      const player2Data = playersData[2] || {};
      console.log("Player1Data: ", player1Data);
      console.log("Player2Data: ", player2Data);
      
      const player1CurrentMetrics = {
        strokeRate: player1Data.strokePerMinute,
        power: player1Data.powerWatts,
        split: player1Data.pace500m,
        distance_goal: player1Data.distance_goal,
        distance: player1Data.distance,
        timestamp: new Date().toISOString(),
        workoutstatus: player1Data.workoutstatus ? workout_state[player1Data.workoutstatus] : 'Waiting',
        player_id: "Player 1" // Use string format for API
      };
      
      const player2CurrentMetrics = {
        strokeRate: player2Data.strokePerMinute,
        power: player2Data.powerWatts,
        split: player2Data.pace500m,
        distance_goal: player2Data.distance_goal,
        distance: player2Data.distance,
        timestamp: new Date().toISOString(),
        workoutstatus: player2Data.workoutstatus ? workout_state[player2Data.workoutstatus] : 'Waiting',
        player_id: "Player 2" // Use string format for API
      };
      
      // Update metrics history for the current player only
      const updatedMetricsHistory = [...previousMetrics, currentMetrics];
      const limitedHistory = updatedMetricsHistory.slice(-5); // Keep last 5 entries
      setPreviousMetrics(limitedHistory);
      
      // Track metrics separately for each player to maintain player-specific history
      if (playerId === 1) {
        // Only update player 1's metrics when we're viewing player 1
        setPlayer1Metrics(limitedHistory);
      } else if (playerId === 2) {
        // Only update player 2's metrics when we're viewing player 2
        setPlayer2Metrics(limitedHistory);
      }
      
      // Prepare the payload
      const payload = {
        // Include current and historical data for both players
        player1CurrentMetrics,
        player2CurrentMetrics,
        player1PreviousMetrics: player1Metrics.slice(-5),
        player2PreviousMetrics: player2Metrics.slice(-5),
        
        // For backward compatibility with existing backend
        currentMetrics, // Current player's metrics
        previousMetrics: limitedHistory, // Current player's history
        
        // Specify which player view we're currently in (both numeric and string formats)
        activePlayer: playerId,
        activePlayerStr: playerIdStr
      };
      
      console.log('Sending coaching data to Bedrock:', payload);
      
      const response = await fetch(BEDROCK_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      
      if (!response.ok) {
        throw new Error(`API request failed with status ${response.status}`);
      }
      
      const data = await response.json();
      const json = JSON.parse(data.body);
      console.log('Recieved bedrock text: ' + JSON.stringify(json));
      // Start word-by-word animation
      const rower1Feedback = JSON.parse(json.text).output.rower1.feedback
      const rower2Feedback = JSON.parse(json.text).output.rower2.feedback

      var newWords = "";
      if (playerId == 1) {
        newWords = rower1Feedback.split(" ");
      } else {
        newWords = rower2Feedback.split(" ");
      }


      setWords(newWords);
      setWordIndex(0);
      
      // Attempt speech synthesis if enabled
      if (speechEnabled) {
        try {
          if (playerId == 1) {
            var speechPrompt = rower1Feedback;
          } else {
            var speechPrompt = rower2Feedback;
          }

          speakingCoach(speechPrompt, playerId);
        } catch (speechError) {
          console.error('Error with speech synthesis:', speechError);
        }
      }
    } catch (err) {
      console.error('Error fetching coaching text:', err);
      setError('Failed to get coaching advice. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  // Toggle mute/unmute
  const toggleSpeech = () => {
    setSpeechEnabled(!speechEnabled);
  };

  // Increase font size
  const increaseFontSize = () => {
    setFontSize(prevSize => Math.min(prevSize + 2, 40)); // Max size 28px
  };

  // Decrease font size
  const decreaseFontSize = () => {
    setFontSize(prevSize => Math.max(prevSize - 2, 12)); // Min size 12px
  };

  return (
    <div className="bedrock-coach flex flex-col h-full">
      <div className="coach-header flex-none">
        <span className="text-sm"></span>
        <div className="coach-controls">
          <button
            className={`font-size-button decrease`}
            onClick={decreaseFontSize}
            aria-label="Decrease font size"
            title="Decrease text size"
          >
            <span className="font-size-icon">A−</span>
          </button>
          <button
            className={`font-size-button increase`}
            onClick={increaseFontSize}
            aria-label="Increase font size"
            title="Increase text size"
          >
            <span className="font-size-icon">A+</span>
          </button>
          <button
            className={`speech-toggle ${speechEnabled ? 'active' : ''}`}
            onClick={toggleSpeech}
            aria-label={`Speech ${speechEnabled ? 'enabled' : 'disabled'}`}
            title={`Speech ${speechEnabled ? 'enabled' : 'disabled'}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="volume-icon">
              <path d="M11 5L6 9H2v6h4l5 4V5z"></path>
              {speechEnabled ? (
                <>
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
                </>
              ) : (
                <path d="M23 9l-9 9"></path>
              )}
            </svg>
          </button>
          <button
            className="refresh-button"
            onClick={fetchCoachingText}
            disabled={loading || !rowingData}
            aria-label="Refresh coaching advice"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M23 4v6h-6"/>
              <path d="M1 20v-6h6"/>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10"/>
              <path d="M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
            </svg>
          </button>
        </div>
      </div>

      <div className="coach-messages flex-1 overflow-auto" style={{ fontSize: `${fontSize}px` }}>
        {loading && !currentMessage && (
          <div className="loading" style={{ fontSize: `inherit` }}>Analyzing your technique...</div>
        )}

        {error && (
          <div className="error" style={{ fontSize: `inherit` }}>{error}</div>
        )}
        
        {/* Current message being animated */}
        {currentMessage && (
          <div className="message-bubble current-message">
            <div className="message-content" style={{ fontSize: `inherit` }}>{currentMessage}</div>
          </div>
        )}

        {/* Previous messages */}
        {messages.map(message => (
          <div key={message.id} className="message-bubble previous-message">
            <div className="message-content" style={{ fontSize: `inherit` }}>{message.text}</div>
          </div>
        ))}
        
        {/* Empty state */}
        {!loading && !error && !currentMessage && messages.length === 0 && (
          <div className="empty-state" style={{ fontSize: `inherit` }}>
            Start rowing to receive real-time coaching feedback!
          </div>
        )}
        
        {/* Invisible element to auto-scroll to */}
        <div ref={messagesEndRef} />
      </div>
    </div>
  );
};

export default BedrockCoach;