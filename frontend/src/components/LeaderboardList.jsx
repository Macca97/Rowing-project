import React, { useState } from 'react';

const LeaderboardList = ({ entries, maxEntries = 10, rankingMode = 'time' }) => {
  const [currentPage, setCurrentPage] = useState(1);
  
  if (!entries || entries.length === 0) {
    return (
      <div className="bg-gray-800/50 rounded-lg p-4 text-center">
        <p className="text-gray-400">No entries available</p>
      </div>
    );
  }

  // Medal component for top 3 positions
  const Medal = ({ rank }) => (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={`${rank === 1 ? 'gold-medal-icon' : 'h-3 w-3'}`}
    >
      <path d="M8.21 13.89 7 23l5-3 5 3-1.21-9.11" />
      <circle cx="12" cy="8" r="7" />
    </svg>
  );

  // Pagination logic
  const totalPages = Math.ceil(entries.length / maxEntries);
  const startIndex = (currentPage - 1) * maxEntries;
  const endIndex = startIndex + maxEntries;
  const currentEntries = entries.slice(startIndex, endIndex);

  // Handle pagination
  const goToPage = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="text-left text-gray-400 border-b border-gray-700">
              <th className="pb-2 font-medium" style={{ width: '50px' }}>#</th>
              <th className="pb-2 font-medium">Name</th>
              <th className="pb-2 font-medium">Time</th>
              <th className="pb-2 font-medium">Form</th>
              <th className="pb-2 font-medium">Pace</th>
            </tr>
          </thead>
          <tbody>
            {currentEntries.map((entry) => (
              <tr
                key={entry.player?.nickName}
                className={`border-b border-gray-700 ${entry.isCurrentRace ? "bg-gray-700/30" : ""}`}
              >
                <td className="py-3">
                  {entry.rank <= 3 ? (
                    <div
                      className={`
                      flex items-center justify-center rounded-full relative
                      ${
                        entry.rank === 1
                          ? "bg-yellow-500/20 text-yellow-400 w-12 h-12 medal-container-gold"  /* Gold - bigger container */
                          : entry.rank === 2
                            ? "bg-gray-400/20 text-gray-300 w-6 h-6"    /* Silver */
                            : "bg-amber-700/20 text-amber-600 w-6 h-6"  /* Bronze */
                      }
                    `}
                    >
                      {entry.rank === 1 ? (
                        <svg 
                          xmlns="http://www.w3.org/2000/svg" 
                          viewBox="0 0 24 24" 
                          fill="none" 
                          stroke="currentColor" 
                          strokeWidth="2" 
                          strokeLinecap="round" 
                          strokeLinejoin="round"
                          width="100" 
                          height="100"
                          style={{position: 'absolute', zIndex: 10}}
                        >
                          <path d="M8.21 13.89 7 23l5-3 5 3-1.21-9.11" />
                          <circle cx="12" cy="8" r="7" />
                        </svg>
                      ) : (
                        <Medal rank={entry.rank} />
                      )}
                    </div>
                  ) : (
                    <span className="text-gray-400">{entry.rank}</span>
                  )}
                </td>
                <td className="py-3 font-medium">
                  {entry.player?.nickName && entry.player.nickName.length > 12 ? `${entry.player.nickName.substring(0, 12)}..` : entry.player?.nickName}
                  {entry.isCurrentRace && (
                    <span className="ml-2 text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded">LIVE</span>
                  )}
                  <span className="ml-4 text-gray-500" style={{ fontSize: '1.3rem', marginLeft: '0.75rem' }}>{Math.floor(entry.rowingResult.distance)}m</span>
                </td>
                <td className="py-3">{entry.rowingResult.time}</td>
                <td className="py-3">{entry.rowingResult.formScore ? `${entry.rowingResult.formScore}` : '-'}</td>
                <td className="py-3">{
                  (() => {
                    let paceValue = entry.rowingResult.pace;
                    
                    // Handle zero or missing pace value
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
                        const calculatedPace = (seconds * 5).toFixed(1);
                          return calculatedPace;
                      }
                      // Fallback if time is also missing
                      return "0.0";
                    }
                    
                    // If it's a number, format with 2 decimal places
                    if (typeof paceValue === 'number') {
                      return paceValue.toFixed(1);
                    }
                    // If it's a string that looks like a number
                    else if (typeof paceValue === 'string' && !isNaN(parseFloat(paceValue))) {
                      // Parse it and format with 1 decimal place
                      return parseFloat(paceValue).toFixed(1);
                    }
                    // Otherwise return as is
                    else {
                      return paceValue || "0.0";
                    }
                  })()
                }</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {/* Pagination Controls - Only show if we have more entries than maxEntries */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center mt-4 space-x-2">
          <button 
            onClick={() => goToPage(currentPage - 1)} 
            disabled={currentPage === 1}
            className={`px-3 py-1 rounded ${currentPage === 1 ? 'bg-gray-700/30 text-gray-500 cursor-not-allowed' : 'bg-gray-700 text-white hover:bg-gray-600'}`}
          >
            Prev
          </button>
          
          <span className="text-gray-400">
            {currentPage} of {totalPages}
          </span>
          
          <button 
            onClick={() => goToPage(currentPage + 1)} 
            disabled={currentPage === totalPages}
            className={`px-3 py-1 rounded ${currentPage === totalPages ? 'bg-gray-700/30 text-gray-500 cursor-not-allowed' : 'bg-gray-700 text-white hover:bg-gray-600'}`}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default LeaderboardList;