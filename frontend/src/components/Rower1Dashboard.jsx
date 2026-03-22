import React from 'react';
import DashboardHeader from './DashboardHeader';
import PlayerDashboard from './PlayerDashboard';
import './Rower1Dashboard.css';

const Rower1Dashboard = () => {
  return (
    <div className="rower1-dashboard dashboard flex flex-col h-screen overflow-hidden text-white" style={{
      background: `linear-gradient(-40deg, rgb(0,42,102,1) 20%, rgb(0,74,158,1) 60%, rgb(0,173,162,1) 99%)`
    }}>
      {/* <DashboardHeader /> */}
      <main className="rower1-main flex-1 px-3 pb-3 overflow-hidden">
        <div className="h-full">
          <PlayerDashboard playerId={1} />
        </div>
      </main>
    </div>
  );
};

export default Rower1Dashboard;