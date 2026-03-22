import React, { useEffect, useState } from 'react';

const RaceTitle = () => {
  const [raceTime, setRaceTime] = useState(0);
  const [isRaceActive, setIsRaceActive] = useState(false);

  // Format seconds to MM:SS format
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  useEffect(() => {
    let interval;

    if (isRaceActive) {
      interval = setInterval(() => {
        setRaceTime((prev) => prev + 1);
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [isRaceActive]);

  // Simulate starting the race after component mounts
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsRaceActive(true);
    }, 5000); // Start after 5 seconds (after countdown)

    return () => clearTimeout(timer);
  }, []);

  // SVG icons
  const UsersIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-blue-400">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );

  const TrophyIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-yellow-400">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  );

  const TimerIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-green-400">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );

  return (
    <header className="bg-gray-800 border-b border-gray-700 mb-6">
      <div className="container mx-auto p-4">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 bg-blue-500 rounded-lg flex items-center justify-center">
              <span className="font-bold text-white">AWS</span>
            </div>
            <div>
              <h1 className="text-xl font-bold">AWS Summit Sydney 2025</h1>
              <p className="text-sm text-gray-400">Rowing Challenge - 2000m Race</p>
            </div>
          </div>

          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-2">
              <UsersIcon />
              <span className="font-medium">2 Participants</span>
            </div>

            <div className="flex items-center space-x-2">
              <TrophyIcon />
              <span className="font-medium">2000m Challenge</span>
            </div>

            <div className="flex items-center space-x-2 bg-gray-700 px-4 py-2 rounded-lg">
              <TimerIcon />
              <span className="font-bold text-lg">{formatTime(raceTime)}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default RaceTitle;