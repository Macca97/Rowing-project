import React from 'react';
import { Link } from 'react-router-dom';
import DashboardHeader from './DashboardHeader';
import { Gauge, Users, Flag } from 'lucide-react'; // Import icons

const HomePage = () => {
  return (
    <div className="dashboard flex flex-col min-h-screen text-white" style={{
      background: `linear-gradient(-40deg, rgb(0,42,102,1) 20%, rgb(0,74,158,1) 60%, rgb(0,173,162,1) 99%)`
    }}>
      <DashboardHeader />

      <main className="flex-1 p-8">
        <div className="max-w-5xl mx-auto text-center">
          <h1 className="text-5xl font-bold mb-8">AWS Rowing Challenge</h1>
          <p className="text-2xl mb-12 max-w-3xl mx-auto">Welcome to the AWS Rowing Challenge dashboard. Select a view to monitor performance metrics or track the race.</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="card p-10 bg-gray-800/80 rounded-2xl hover:bg-gray-700 transition-all shadow-xl transform hover:scale-105 hover:shadow-2xl duration-300">
              <div className="flex justify-center mb-6">
                <Gauge size={64} className="text-blue-400" />
              </div>
              <h2 className="text-3xl font-bold mb-4">Rower 1</h2>
              <p className="text-xl mb-8">View and monitor the performance metrics for Rower 1.</p>
              <Link to="/rower1" className="px-8 py-4 bg-blue-600 rounded-lg hover:bg-blue-500 transition-colors inline-block text-xl font-semibold shadow-lg">
                View Dashboard
              </Link>
            </div>

            <div className="card p-10 bg-gray-800/80 rounded-2xl hover:bg-gray-700 transition-all shadow-xl transform hover:scale-105 hover:shadow-2xl duration-300">
              <div className="flex justify-center mb-6">
                <Gauge size={64} className="text-green-400" />
              </div>
              <h2 className="text-3xl font-bold mb-4">Rower 2</h2>
              <p className="text-xl mb-8">View and monitor the performance metrics for Rower 2.</p>
              <Link to="/rower2" className="px-8 py-4 bg-green-600 rounded-lg hover:bg-green-500 transition-colors inline-block text-xl font-semibold shadow-lg">
                View Dashboard
              </Link>
            </div>
          </div>

          <div className="mt-14">
            <div className="card p-10 bg-gray-800/80 rounded-2xl hover:bg-gray-700 transition-all shadow-xl transform hover:scale-105 hover:shadow-2xl duration-300 max-w-2xl mx-auto">
              <div className="flex justify-center mb-6">
                <Flag size={64} className="text-red-400" />
              </div>
              <h2 className="text-3xl font-bold mb-4">Race View</h2>
              <p className="text-xl mb-8">View the racing competition between Rower 1 and Rower 2.</p>
              <Link to="/race" className="px-8 py-4 bg-red-600 rounded-lg hover:bg-red-500 transition-colors inline-block text-xl font-semibold shadow-lg">
                View Race
              </Link>
            </div>
          </div>

          <div className="mt-10 opacity-70 hover:opacity-100 transition-opacity">
            <Link to="/admin" className="text-gray-300 hover:text-white underline">Admin Panel</Link>
          </div>
        </div>
      </main>
    </div>
  );
};

export default HomePage;