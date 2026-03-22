import React, { useEffect, useRef, useState } from 'react';
import './LeaderboardEmbed.css';

const LeaderboardEmbed = () => {
  const iframeRef = useRef(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const handleIframeLoad = () => {
      console.log('Iframe loaded successfully');
      setLoadError(false);
    };

    const handleIframeError = () => {
      console.error('Failed to load iframe');
      setLoadError(true);
    };

    const iframe = iframeRef.current;
    if (iframe) {
      iframe.addEventListener('load', handleIframeLoad);
      iframe.addEventListener('error', handleIframeError);
    }

    return () => {
      if (iframe) {
        iframe.removeEventListener('load', handleIframeLoad);
        iframe.removeEventListener('error', handleIframeError);
      }
    };
  }, []);

  if (loadError) {
    return (
      <div className="leaderboard-error">
        <p>Unable to load leaderboard.</p>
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
  }

  return (
    <div className="leaderboard-embed">
      <iframe
        ref={iframeRef}
        src="https://d16rbvzgk015h1.cloudfront.net/"
        title="Race Leaderboard"
        className="leaderboard-iframe"
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        onError={() => setLoadError(true)}
      ></iframe>
    </div>
  );
};

export default LeaderboardEmbed;
