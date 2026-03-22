import React from 'react';
import './LeaderboardPlaceholder.css';

const LeaderboardPlaceholder = () => {
  return (
    <div className="leaderboard-content">
      <p>Leaderboard cannot be embedded due to security restrictions:</p>
      <ul>
        <li>X-Frame-Options: DENY</li>
        <li>Content-Security-Policy restrictions</li>
      </ul>
      <p>Please visit directly at:</p>
      <a 
        href="https://d16rbvzgk015h1.cloudfront.net/" 
        target="_blank" 
        rel="noopener noreferrer"
        className="leaderboard-link"
      >
        Open Leaderboard
      </a>
    </div>
  );
};

export default LeaderboardPlaceholder;
