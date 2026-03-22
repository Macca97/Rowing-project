import React from 'react';
import DashboardHeader from './DashboardHeader';
import VideoPlaceholder from './VideoPlaceholder';
import MetricsDisplay from './MetricsDisplay';
import PowerCurveChart from './PowerCurveChart';
import BedrockCoach from './BedrockCoach';
import WebSocketHandler from '../WebSocketHandler';

const Dashboard = () => {
  return (
    <div className="dashboard flex flex-col min-h-screen text-white" style={{
      background: `linear-gradient(-40deg, rgb(0,42,102,1) 20%, rgb(0,74,158,1) 60%, rgb(0,173,162,1) 99%)`
    }}>
      <DashboardHeader />

      <main className="flex-1 p-4">
        {/* Two-by-two grid layout to divide the screen into equal quadrants */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-full">
          {/* Top row */}
          <div className="flex flex-col h-[calc(50vh-4rem)]">
            {/* Top left - Video feed */}
            <div className="card h-full flex-1 overflow-hidden flex flex-col">
              <h2 className="text-lg font-semibold mb-2">Video Feed</h2>
              <div className="flex-1">
                <VideoPlaceholder />
              </div>
            </div>
          </div>

          <div className="flex flex-col h-[calc(50vh-4rem)]">
            {/* Top right - Metrics */}
            <div className="card h-full flex-1 overflow-hidden flex flex-col">
              <h2 className="text-lg font-semibold mb-2">Metrics</h2>
              <div className="flex-1 overflow-auto py-2">
                <MetricsDisplay />
              </div>
            </div>
          </div>

          {/* Bottom row */}
          <div className="flex flex-col h-[calc(50vh-4rem)]">
            {/* Bottom left - Force Curve */}
            <div className="card h-full flex-1 overflow-hidden flex flex-col">
              <h2 className="text-lg font-semibold mb-2">Force Curve</h2>
              <div className="flex-1">
                <PowerCurveChart />
              </div>
            </div>
          </div>

          <div className="flex flex-col h-[calc(50vh-4rem)]">
            {/* Bottom right - AI Coach */}
            <div className="card h-full flex-1 overflow-hidden">
              <h2 className="text-lg font-semibold mb-2">AI Coach</h2>
              <div className="h-[calc(100%-2rem)]">
                <BedrockCoach />
              </div>
            </div>
          </div>
        </div>
      </main>

    </div>
  );
};

export default Dashboard;