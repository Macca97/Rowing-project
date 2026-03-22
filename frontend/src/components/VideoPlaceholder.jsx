import React, { useRef, useEffect, useState } from 'react';
import Hls from 'hls.js';
import overlayFrame from '../assets/overlay-frame.png';
import './VideoPlaceholder.css';
import { usePlayerContext } from './PlayerDashboard';


const VideoPlaceholder = () => {
  const videoRef = useRef();
  const [videoReady, setVideoReady] = useState(false);
  const playerId = usePlayerContext();
  const streamUrl = `https://172.21.88.221:8080/row${2 - playerId}/index.m3u8`;

  useEffect(() => {
    let hls;

    const handlePlaying = () => setVideoReady(true);
    const video = videoRef.current;

    if (Hls.isSupported()) {
      hls = new Hls({
        liveSyncDuration: 1,
        maxLiveSyncPlaybackRate: 1.5,
        lowLatencyMode: true
      });
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play();
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = streamUrl;
    }

    video.addEventListener('playing', handlePlaying);
    return () => {
      if (hls) hls.destroy();
      video.removeEventListener('playing', handlePlaying);
    };
  }, [streamUrl]);

  return (
    <div className="video-placeholder enhanced-border" style={{ position: 'relative', width: '100%', height: '100%' }}>
      <img
        src={overlayFrame}
        alt=""
        className="overlay-frame"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          zIndex: 5,
          pointerEvents: 'none'
        }}
      />
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="sci-fi-border"
        style={{
          position: 'absolute',
          top: '4.2%',
          left: '1.9%',
          width: '95.8%',
          height: '91.7%',
          objectFit: 'cover',
          zIndex: 6,
          borderRadius: '0'
        }}
      />
      {!videoReady && (
        <div className="placeholder-content" style={{ position: 'absolute', top: '40%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 4 }}>
          <div className="text-xl font-semibold mb-2">Live Rowing Feed</div>
          <div className="text-sm text-gray-400">Computer vision powered by AWS SageMaker</div>
        </div>
      )}
      <div className="live-indicator-sci-fi" style={{ position: 'absolute', top: '16px', left: '16px', zIndex: 4 }}>
        <span className="live-dot"></span>
        <span className="live-label">LIVE</span>
      </div>
    </div>
  );
};

export default VideoPlaceholder;
