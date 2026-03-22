import React from 'react';
import './LeaderboardLeader.css';

const LeaderboardLeader = ({ leader, rankingMode = 'time' }) => {
  if (!leader || leader.length === 0) {
    return (
      <div className="bg-gray-800/50 rounded-lg p-4 mb-4 text-center">
        <p className="text-gray-400">No leader data available</p>
      </div>
    );
  }

  const entry = leader[0];
  // Medal component for top position
  const Medal = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <path d="M8.21 13.89 7 23l5-3 5 3-1.21-9.11" />
      <circle cx="12" cy="8" r="7" />
    </svg>
  );

  return (
    <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 mb-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="bg-yellow-500/20 text-yellow-400 flex items-center justify-center w-8 h-8 rounded-full">
            <Medal />
          </div>
          <div>
            <div>
              <h3 className="leader-name">
                {entry.player?.nickName && entry.player.nickName.length > 10 ? `${entry.player.nickName.substring(0, 10)}..` : entry.player?.nickName}
                <span className="text-gray-500" style={{ fontSize: '1.3rem', marginLeft: '0.75rem', fontWeight: 'normal' }}>{Math.floor(entry.rowingResult.distance)}m</span>
              </h3>
            </div>
            {entry.isCurrentRace && (
              <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded">LIVE</span>
            )}
          </div>
        </div>
        <div className="text-right">
          <div className="time-value">
            {rankingMode === 'time' 
              ? `Time: ${entry.rowingResult.time}`
              : `Pace: ${(() => {
                  let paceValue = entry.rowingResult.pace;
                  if (paceValue === 0 || paceValue === "0" || paceValue === "0.0" || !paceValue) {
                    // Calculate pace as 5 times the rower's time
                    const timeStr = entry.rowingResult.time;
                    if (timeStr) {
                      let seconds;
                      if (timeStr.includes(':')) {
                        // Format: MM:SS.ms
                        const [minutes, secondsMs] = timeStr.split(':');
                        const [secs] = secondsMs.split('.');
                        seconds = parseInt(minutes) * 60 + parseInt(secs);
                      } else {
                        // Format: SS.ms
                        const [secs] = timeStr.split('.');
                        seconds = parseInt(secs);
                      }
                      return (seconds * 5).toFixed(1);
                    }
                    return "0.0";
                  }
                  if (typeof paceValue === 'number') {
                    return paceValue.toFixed(1);
                  }
                  if (typeof paceValue === 'string' && !isNaN(parseFloat(paceValue))) {
                    return parseFloat(paceValue).toFixed(1);
                  }
                  return paceValue || "0.0";
                })()}`
            }
          </div>
          <div className="metrics-row" style={{ marginTop: '-0.5rem' }}>
            <div className="text-sm text-gray-400">
              Form: {entry.rowingResult.formScore ? entry.rowingResult.formScore : '-'}
            </div>
            <div className="text-sm text-gray-400 ml-4">
              {rankingMode === 'time' ? 'Pace' : 'Time'}: {rankingMode === 'time' ? (() => {
                let paceValue = entry.rowingResult.pace;
                if (paceValue === 0 || paceValue === "0" || paceValue === "0.0" || !paceValue) {
                  // Calculate pace as 5 times the rower's time
                  const timeStr = entry.rowingResult.time;
                  if (timeStr) {
                    let seconds;
                    if (timeStr.includes(':')) {
                      // Format: MM:SS.ms
                      const [minutes, secondsMs] = timeStr.split(':');
                      const [secs] = secondsMs.split('.');
                      seconds = parseInt(minutes) * 60 + parseInt(secs);
                    } else {
                      // Format: SS.ms
                      const [secs] = timeStr.split('.');
                      seconds = parseInt(secs);
                    }
                    return (seconds * 5).toFixed(1);
                  }
                  return "0.0";
                }
                if (typeof paceValue === 'number') {
                  return paceValue.toFixed(1);
                }
                if (typeof paceValue === 'string' && !isNaN(parseFloat(paceValue))) {
                  return parseFloat(paceValue).toFixed(1);
                }
                return paceValue || "0.0";
              })() : entry.rowingResult.time}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeaderboardLeader;