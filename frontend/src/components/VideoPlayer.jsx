import React, { useEffect, useRef } from 'react';
import videojs from 'video.js';
import 'video.js/dist/video-js.css';
import './VideoPlayer.css';
const VideoPlayer = ({ streamUrl }) => {
  const videoRef = useRef(null);
  const playerRef = useRef(null);
  const cleanupIntervalRef = useRef(null);
  useEffect(() => {
    if (!playerRef.current && videoRef.current) {
      const videoElement = videoRef.current;
      const player = videojs(videoElement, {
        autoplay: true,
        controls: true,
        responsive: true,
        fluid: true,
        html5: {
          hls: {
            maxBufferLength: 30,
            maxBufferSize: 60 * 1000 * 1000,
            maxBufferHole: 0.5
          }
        },
        sources: [{
          src: streamUrl,
          type: streamUrl.includes('.m3u8') ? 'application/x-mpegURL' : 'rtmp/mp4'
        }]
      }, () => {
        playerRef.current = player;
      });
      // Buffer cleanup interval
      cleanupIntervalRef.current = setInterval(() => {
        if (playerRef.current?.tech_?.sourceBuffer_) {
          const currentTime = playerRef.current.currentTime();
          const buffer = playerRef.current.tech_.sourceBuffer_;
          if (currentTime > 30) {
            buffer.remove(0, currentTime - 30);
          }
        }
      }, 10000);
    } else if (playerRef.current) {
      const player = playerRef.current;
      player.src({
        src: streamUrl,
        type: streamUrl.includes('.m3u8') ? 'application/x-mpegURL' : 'rtmp/mp4'
      });
    }
    return () => {
      if (cleanupIntervalRef.current) {
        clearInterval(cleanupIntervalRef.current);
      }
      if (playerRef.current) {
        if (playerRef.current.tech_?.sourceBuffer_) {
          playerRef.current.tech_.sourceBuffer_.abort();
        }
        playerRef.current.dispose();
        playerRef.current = null;
      }
    };
  }, [streamUrl]);
  return (
    <div className="video-player-container">
      <div data-vjs-player>
        <video
          ref={videoRef}
          className="video-js vjs-big-play-centered"
          preload="auto"
          autoPlay
        />
      </div>
    </div>
  );
};
export default VideoPlayer;