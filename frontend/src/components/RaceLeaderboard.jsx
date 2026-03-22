import React, { useEffect, useState, useCallback } from 'react';
import { useRowingData } from '../context/RowingDataContext';
import LeaderboardTitle from './LeaderboardTitle';
import LeaderboardLeader from './LeaderboardLeader';
import LeaderboardList from './LeaderboardList';
import * as api from "../utils/graphql";
import {
  debounce,
  useSubscriptionErrorHandler,
  leaderboardEntriesWithRanking,
} from "../utils";
import useSWR from 'swr';

// Helper to get pace value, calculating from time if pace is 0
const getPaceValue = (pace, time) => {
  if (pace === 0 || pace === "0" || pace === "0.0" || !pace) {
    // Calculate pace as 5 times the time if available
    if (time) {
      let seconds;
      if (time.includes(':')) {
        // Format: MM:SS.ms
        const [minutes, secondsMs] = time.split(':');
        const [secs] = secondsMs.split('.');
        seconds = parseInt(minutes) * 60 + parseInt(secs);
      } else {
        // Format: SS.ms
        const [secs] = time.split('.');
        seconds = parseInt(secs);
      }
      return seconds * 5;
    }
    // Fallback if time is also missing
    return 0;
  }
  return typeof pace === 'string' ? parseFloat(pace) : pace;
};

// Ranking by time (fastest times first)
const rankLeaderboardByTime = (entries) => {
  return entries
    .slice()
    .sort((a, b) => 
      convertTimeToSeconds(a.rowingResult?.time) - convertTimeToSeconds(b.rowingResult?.time)
    )
    .map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
    }));
};

// Ranking by pace (fastest pace first)
const rankLeaderboardByPace = (entries) => {
  return entries
    .slice()
    .sort((a, b) => {
      // Get pace values, calculating from time if pace is 0
      const paceA = getPaceValue(a.rowingResult?.pace, a.rowingResult?.time);
      const paceB = getPaceValue(b.rowingResult?.pace, b.rowingResult?.time);
      // Sort by pace (lower is better)
      return paceA - paceB;
    })
    .map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
    }));
};

// Function that chooses the right ranking method based on mode
const rowingLeaderboardEntriesWithRanking = (entries, mode = 'time') => {
  return mode === 'time' 
    ? rankLeaderboardByTime(entries)
    : rankLeaderboardByPace(entries);
};

  export const convertTimeToSeconds = (timeStr) => {
  if (!timeStr) return Number.MAX_VALUE; // Put entries with no time at the end
  
  if (timeStr.includes(':')) {
    // Format: MM:SS.ms
    const [minutes, secondsMs] = timeStr.split(':');
    const [seconds, milliseconds = '0'] = secondsMs.split('.');
    return (
      parseInt(minutes) * 60 * 1000 +
      parseInt(seconds) * 1000 +
      parseInt(milliseconds) * 10
    );
  } else {
    // Format: SS.ms
    const [seconds, decimals = '0'] = timeStr.split('.');
    return parseInt(seconds) * 1000 + parseInt(decimals.padEnd(2, '0')) * 10;
  }
};

// // Create a ranking function specific to rowing leaderboard entries
// const rowingLeaderboardEntriesWithRanking = (entries) => {
//   return entries
//     .slice()
//     .sort((a, b) => a.seconds - b.seconds)
//     .map((entry, idx) => ({
//       ...entry,
//       rank: idx + 1,
//     }));
// };

const RaceLeaderboard = ({ maxLeaderboardEntries = 10 }) => {
  const { playersData } = useRowingData();
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [reconnectCount, setReconnectCount] = useState(0);
  const [leaderboard, setLeaderboard] = useState([]);
  const [rankingMode, setRankingMode] = useState('time'); // 'time' or 'pace'

  const reconnect = useCallback(
    debounce(() => setReconnectCount((state) => state + 1)),
    []
  );

  const { data: rowingLeaderboard, mutate } = useSWR("rowingLeaderboard", () =>
    api
      .fetchRowingLeaderboard()
      .then((page) => {
        setLeaderboard(rowingLeaderboardEntriesWithRanking(
          page.entries.map(entry => {
            const [minutes, seconds] = entry.rowingResult.time.split(':');
            return { ...entry, ...{seconds: (+minutes * 60) + (+seconds)}}
          }), 
          rankingMode
        ))
      })
  );
  
  // Auto-refresh leaderboard data every 30 seconds
  useEffect(() => {
    
    // Custom fetch function that preserves ranking mode
    const fetchWithCurrentRankingMode = () => {
      return api
        .fetchRowingLeaderboard()
        .then((page) => {
          const processedEntries = rowingLeaderboardEntriesWithRanking(
            page.entries.map(entry => {
              const [minutes, seconds] = entry.rowingResult.time.split(':');
              return { ...entry, ...{seconds: (+minutes * 60) + (+seconds)}};
            }),
            rankingMode
          );
          setLeaderboard(processedEntries);
          return processedEntries;
        });
    };
    
    // Initial fetch
    mutate(fetchWithCurrentRankingMode, { revalidate: false });
    
    // Set up interval for refreshing every 30 seconds
    const refreshInterval = setInterval(() => {
      mutate(fetchWithCurrentRankingMode, { revalidate: false });
    }, 30000);
    
    // Clean up interval on component unmount
    return () => {
      clearInterval(refreshInterval);
    };
  }, [mutate, rankingMode]);

  const [rowingLeaderboardErrorHandler, rowingLeaderboardErrorCleanup] =
    useSubscriptionErrorHandler("rowingLeaderboard", reconnect);
  useEffect(() => {
    const subscription = api.getRowingLeaderboardObservable().subscribe((result) => {
      const page = result.value.data?.rowingLeaderboardUpdated;
      if (page) {
        // Process the subscription data
        const processedEntries = rowingLeaderboardEntriesWithRanking(
          page.entries.map(entry => {
            const [minutes, seconds] = entry.rowingResult.time.split(':');
            return { ...entry, ...{seconds: (+minutes * 60) + (+seconds)}}
          }),
          rankingMode
        );
        
        // Update the same leaderboard state used for rendering
        setLeaderboard(processedEntries);
        
        // Also update the SWR cache
        mutate(processedEntries, {
          revalidate: false,
        });
      }
    }, rowingLeaderboardErrorHandler);
    
    return () => {
      subscription.unsubscribe();
      rowingLeaderboardErrorCleanup();
    };
  }, [reconnectCount, rowingLeaderboardErrorHandler, rowingLeaderboardErrorCleanup, mutate]);


 

  // Simple debounce implementation
  const debounceLocal = (func, wait) => {
    let timeout;
    return (...args) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  };

  // Debounced update function to prevent too many re-renders
  const debouncedUpdate = useCallback(
    debounceLocal((data) => {
      updateLeaderboardData(data);
    }, 300),
    []
  );

  // Function to update leaderboard with new data
  const updateLeaderboardData = (data) => {
    if (!data) return;

    setLeaderboard((prev) => {
      const updated = [...prev];

      // Find current racers
      const rower1Index = updated.findIndex((entry) => entry.name === "Rower 1");
      const rower2Index = updated.findIndex((entry) => entry.name === "Rower 2");

      if (rower1Index !== -1 && rower2Index !== -1) {
        // Update with real data if available
        if (data[1]) {
          updated[rower1Index].distance = data[1].distance || updated[rower1Index].distance;
          if (data[1].pace500m !== undefined) {
            // Calculate pace from time if pace is 0
            let paceValue = data[1].pace500m;
            if (paceValue === 0) {
              // Get the time for this rower
              const timeStr = updated[rower1Index].time || '0';
              let seconds;
              if (timeStr.includes(':')) {
                const [minutes, secondsMs] = timeStr.split(':');
                const [secs] = secondsMs.split('.');
                seconds = parseInt(minutes) * 60 + parseInt(secs);
              } else {
                const [secs] = timeStr.split('.');
                seconds = parseInt(secs);
              }
              // Calculate pace as 5x time
              paceValue = seconds * 5;
              // Store the value directly as the split time
              updated[rower1Index].splitTime = paceValue.toString();
            } else {
              // Convert to minutes:seconds format for non-zero values
              const splitMinutes = Math.floor(paceValue / 60);
              const splitRemainder = Math.floor(paceValue % 60);
              updated[rower1Index].splitTime = `${splitMinutes}:${splitRemainder.toString().padStart(2, "0")}`;
            }
          }
        } else {
          // Simulate data if not available
          updated[rower1Index].distance += Math.random() * 10;

          const rower1Progress = updated[rower1Index].distance / 2000;
          if (rower1Progress > 0) {
            const splitSeconds = 108 + Math.sin(rower1Progress * 10) * 5;
            const splitMinutes = Math.floor(splitSeconds / 60);
            const splitRemainder = Math.floor(splitSeconds % 60);
            updated[rower1Index].splitTime = `${splitMinutes}:${splitRemainder.toString().padStart(2, "0")}`;
          }
        }

        // Update with real data if available
        if (data[2]) {
          updated[rower2Index].distance = data[2].distance || updated[rower2Index].distance;
          if (data[2].pace500m !== undefined) {
            // Calculate pace from time if pace is 0
            let paceValue = data[2].pace500m;
            if (paceValue === 0) {
              // Get the time for this rower
              const timeStr = updated[rower2Index].time || '0';
              let seconds;
              if (timeStr.includes(':')) {
                const [minutes, secondsMs] = timeStr.split(':');
                const [secs] = secondsMs.split('.');
                seconds = parseInt(minutes) * 60 + parseInt(secs);
              } else {
                const [secs] = timeStr.split('.');
                seconds = parseInt(secs);
              }
              // Calculate pace as 5x time
              paceValue = seconds * 5;
              // Store the value directly as the split time
              updated[rower2Index].splitTime = paceValue.toString();
            } else {
              // Convert to minutes:seconds format for non-zero values
              const splitMinutes = Math.floor(paceValue / 60);
              const splitRemainder = Math.floor(paceValue % 60);
              updated[rower2Index].splitTime = `${splitMinutes}:${splitRemainder.toString().padStart(2, "0")}`;
            }
          }
        } else {
          // Simulate data if not available
          updated[rower2Index].distance += Math.random() * 9.5;

          const rower2Progress = updated[rower2Index].distance / 2000;
          if (rower2Progress > 0) {
            const splitSeconds = 110 + Math.sin(rower2Progress * 10) * 5;
            const splitMinutes = Math.floor(splitSeconds / 60);
            const splitRemainder = Math.floor(splitSeconds % 60);
            updated[rower2Index].splitTime = `${splitMinutes}:${splitRemainder.toString().padStart(2, "0")}`;
          }
        }

        // Sort by distance (descending)
        updated.sort((a, b) => b.distance - a.distance);

        // Update positions
        updated.forEach((entry, index) => {
          entry.position = index + 1;
        });
      }

      return updated;
    });
  };

  // Effect to handle real-time player data updates every second
  useEffect(() => {
    if (!playersData) {
      setLoading(true);
      return;
    }

    try {
      setLoading(false);

      const interval = setInterval(() => {
        debouncedUpdate(playersData);
      }, 3000);

      return () => {
        clearInterval(interval);
      };
    } catch (err) {
      setError(err.message || 'An error occurred while updating the leaderboard');
      setLoading(false);
    }
  }, [playersData, debouncedUpdate]);

  // Get the leader (first position)
  const leader = leaderboard.filter(entry => entry.position === 1);

  // Get the rest of the entries
  const otherEntries = leaderboard.filter(entry => entry.position > 1);

  // Error handling
  if (error) {
    return (
      <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-400">
        <p>Error: {error}</p>
        <button
          className="mt-2 px-3 py-1 bg-red-500/20 hover:bg-red-500/30 rounded"
          onClick={() => setError(null)}
        >
          Retry
        </button>
      </div>
    );
  }

  // Function to toggle ranking mode
  const toggleRankingMode = () => {
    const newMode = rankingMode === 'time' ? 'pace' : 'time';
    
    // Set the new ranking mode
    setRankingMode(newMode);
    
    // Re-rank the current leaderboard with the new mode without fetching new data
    if (leaderboard.length > 0) {
      const rerankedData = rowingLeaderboardEntriesWithRanking([...leaderboard], newMode);
      setLeaderboard(rerankedData);
    }
    
    // No need to trigger a full refresh since we just need to re-sort
    // existing data with the new ranking mode
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <LeaderboardTitle />
        <div>
          <button 
            onClick={toggleRankingMode}
            className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded text-sm flex items-center"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
            </svg>
            Ranked by: {rankingMode === 'time' ? 'Time' : 'Pace'}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="bg-gray-800/50 rounded-lg p-4 text-center">
          <p className="text-gray-400">Loading leaderboard data...</p>
        </div>
      ) : (
        <>
          <LeaderboardLeader 
            leader={leaderboard.filter((leader) => leader.rank === 1)} 
            rankingMode={rankingMode} 
          />
          <LeaderboardList 
            entries={leaderboard.filter((leader) => leader.rank > 1)} 
            maxEntries={maxLeaderboardEntries}
            rankingMode={rankingMode}
          />
        </>
      )}
    </div>
  );
};

export default RaceLeaderboard;