import React, { useEffect, useRef } from 'react';

const RaceQRCode = () => {
  const qrRef = useRef(null);

  useEffect(() => {
    if (!qrRef.current) return;

    // Draw a simple QR code-like pattern
    // In a real app, you would use a QR code generation library
    const drawQRCode = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 200;
      canvas.height = 200;
      const ctx = canvas.getContext("2d");

      if (!ctx) return;

      // Clear canvas
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 200, 200);

      // Draw QR code-like pattern
      ctx.fillStyle = "black";

      // Draw position markers (corners)
      // Top-left
      ctx.fillRect(10, 10, 30, 30);
      ctx.fillStyle = "white";
      ctx.fillRect(15, 15, 20, 20);
      ctx.fillStyle = "black";
      ctx.fillRect(20, 20, 10, 10);

      // Top-right
      ctx.fillStyle = "black";
      ctx.fillRect(160, 10, 30, 30);
      ctx.fillStyle = "white";
      ctx.fillRect(165, 15, 20, 20);
      ctx.fillStyle = "black";
      ctx.fillRect(170, 20, 10, 10);

      // Bottom-left
      ctx.fillStyle = "black";
      ctx.fillRect(10, 160, 30, 30);
      ctx.fillStyle = "white";
      ctx.fillRect(15, 165, 20, 20);
      ctx.fillStyle = "black";
      ctx.fillRect(20, 170, 10, 10);

      // Draw data cells (simplified pattern)
      ctx.fillStyle = "black";
      const cellSize = 10;
      for (let i = 0; i < 15; i++) {
        for (let j = 0; j < 15; j++) {
          if (Math.random() > 0.5) {
            ctx.fillRect(50 + i * cellSize, 50 + j * cellSize, cellSize, cellSize);
          }
        }
      }

      // Add to DOM
      if (qrRef.current) {
        qrRef.current.innerHTML = "";
        qrRef.current.appendChild(canvas);
      }
    };

    drawQRCode();
  }, []);

  return (
    <div className="flex flex-col items-center text-center">
      <div className="flex items-center space-x-2 mb-4">
        <div className="h-5 w-5 text-blue-400">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect width="5" height="5" x="3" y="3" rx="1" />
            <rect width="5" height="5" x="16" y="3" rx="1" />
            <rect width="5" height="5" x="3" y="16" rx="1" />
            <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
            <path d="M21 21v.01" />
            <path d="M12 7v3a2 2 0 0 1-2 2H7" />
            <path d="M12 12v.01" />
          </svg>
        </div>
        <h2 className="text-xl font-bold">Scan to Join</h2>
      </div>

      <div ref={qrRef} className="bg-white p-4 rounded-lg mb-4" />

      <p className="text-gray-400 mb-4">Scan this code to join the race or view live results on your device</p>

      <button className="px-3 py-1 rounded-md text-sm bg-gray-700 hover:bg-gray-600 transition-colors border border-gray-600 flex items-center">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 h-4 w-4">
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
          <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
        </svg>
        Share Race Link
      </button>
    </div>
  );
};

export default RaceQRCode;