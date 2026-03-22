// COMMENTED OUT - AdminPage.jsx is no longer used, AdminModernPage is the current admin interface
/*
import React, { useState, useEffect, useRef } from 'react';
import { useRowingData } from '../context/RowingDataContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
// import { mqtt, auth, iot } from 'aws-iot-device-sdk-v2';
import './AdminPage.css';

const AdminPage = () => {
  const { rowingData, resetRowingData, updateRowingData } = useRowingData();
  const [sessionData, setSessionData] = useState([]);
  const [selectedWorkout, setSelectedWorkout] = useState('100m');
  const [isLoading, setIsLoading] = useState(false);
  // const [mqttConnected, setMqttConnected] = useState(false);
  // const [mqttConfig, setMqttConfig] = useState({
  //   endpoint: '',
  //   clientId: `rowing-client-${Math.random().toString(16).substring(2, 10)}`,
  //   topic: 'erg/actions'
  // });
  // const [mqttMessages, setMqttMessages] = useState([]);
  // const mqttClientRef = useRef(null);

  useEffect(() => {
    // In a real application, you would fetch historical sessions from a backend API
    // For this demo, we'll simulate some session data
    setSessionData([
      { id: 1, date: '2023-08-01', duration: '30m', distance: '5000m', avgPower: '150W' },
      { id: 2, date: '2023-08-03', duration: '45m', distance: '8000m', avgPower: '165W' },
      { id: 3, date: '2023-08-05', duration: '25m', distance: '4500m', avgPower: '155W' }
    ]);
  }, []);

  const handleClearCurrentSession = () => {
    resetRowingData();
    // alert('Current session data cleared!');
  };

  const handleDeleteSession = (id) => {
    // In a real app, you would send a delete request to your backend
    setSessionData(sessionData.filter(session => session.id !== id));
    // alert(`Session ${id} deleted!`);
  };
  
  // const handleMqttConnect = async () => {
  //   try {
  //     if (!mqttConfig.endpoint) {
  //       alert('Please enter an MQTT endpoint');
  //       return;
  //     }

  //     // Extract region from endpoint or default to us-east-1
  //     // const region = mqttConfig.endpoint.split('.')[2] || 'us-east-1';

  //     // Create WebSocket connection config
  //     // const wsConfig = new mqtt.WebsocketConfig();
      
  //     // Create MQTT5 client builder
  //     const builder = iot.AwsIotMqtt5ClientConfigBuilder
  //       .newWebsocketMqttBuilderWithUrlAndCredentialsProvider(
  //         `wss://${mqttConfig.endpoint}/mqtt`,
  //         {
  //           getCredentials: async () => {
  //             // In a real application, you would integrate with AWS credentials
  //             // For demo purposes, we're using anonymous connection
  //             return Promise.resolve({

  //           }
  //         }
  //       )
  //       .withClientId(mqttConfig.clientId);

  //     // Create MQTT5 client
  //     const mqtt5Client = new mqtt.Mqtt5Client(builder.build());
      
  //     // Store the client reference
  //     mqttClientRef.current = mqtt5Client;

  //     // Set up connection callbacks
  //     mqtt5Client.on('connectionSuccess', (eventData) => {
  //       console.log('Connected to MQTT:', eventData);
  //       setMqttConnected(true);
        
  //       // Clear previous messages
  //       setMqttMessages([]);
        
  //       // Subscribe to the topic after successful connection
  //       const subscription = {
  //         topicFilter: mqttConfig.topic,
  //         qos: mqtt.QoS.AtLeastOnce
  //       };
        
  //       mqtt5Client.subscribe(subscription)
  //         .then((response) => console.log('Subscribed successfully:', response))
  //         .catch((err) => console.error('Subscribe error:', err));
  //     });
      
  //     mqtt5Client.on('connectionFailure', (eventData) => {
  //       console.error('MQTT Connection Failure:', eventData);
  //       alert(`MQTT Connection Failure: ${eventData.errorCode}`);
  //       setMqttConnected(false);
  //     });
      
  //     mqtt5Client.on('disconnection', (eventData) => {
  //       console.log('MQTT Client disconnected:', eventData);
  //       setMqttConnected(false);
  //     });
      
  //     mqtt5Client.on('messageReceived', (eventData) => {
  //       try {
  //         const topic = eventData.message.topicName;
  //         const payload = eventData.message.payload;
  //         const message = JSON.parse(new TextDecoder().decode(payload));
          
  //         setMqttMessages(prev => [
  //           {
  //             time: new Date().toLocaleTimeString(),
  //             topic,
  //             payload: message
  //           },
  //           ...prev.slice(0, 19) // Keep only the most recent 20 messages
  //         ]);
          
  //         // If the message contains rowing data, update the context
  //         const rowingDataFields = {
  //           time: message.time,
  //           distance: message.distance,
  //           stroke: message.strokeCount,
  //           strokePerMinute: message.strokeRate,
  //           powerWatts: message.powerWatts,
  //           paceSeconds: message.paceSeconds,
  //           caloriesPerHour: message.caloriesPerHour,
  //           heartRate: message.heartRate
  //         };
          
  //         // Check if we have any valid rowing data fields
  //         const hasRowingData = Object.values(rowingDataFields).some(val => val !== undefined);
          
  //         if (hasRowingData) {
  //           // Filter out undefined values
  //           const validData = Object.fromEntries(
  //             Object.entries(rowingDataFields).filter(([_, v]) => v !== undefined)
  //           );
            
  //           // Update rowing data context with the filtered data
  //           updateRowingData(validData);
            
  //           console.log('Updated rowing data from MQTT:', validData);
  //         }
  //       } catch (err) {
  //         console.error('Error parsing MQTT message:', err);
  //       }
  //     });
      
  //     // Connect to the broker
  //     await mqtt5Client.start();
      
  //   } catch (error) {
  //     console.error('Error setting up MQTT connection:', error);
  //     alert(`Failed to connect: ${error.message}`);
  //   }
  // };

  // const handleMqttDisconnect = async () => {
  //   if (mqttClientRef.current) {
  //     try {
  //       await mqttClientRef.current.stop();
  //       console.log('MQTT client disconnected');
  //       setMqttConnected(false);
  //       mqttClientRef.current = null;
  //     } catch (error) {
  //       console.error('Error disconnecting MQTT client:', error);
  //     }
  //   }
  // };

  // // Cleanup on component unmount
  // useEffect(() => {
  //   return () => {
  //     handleMqttDisconnect();
  //   };
  // }, []);
  
  const handleStartWorkout = async () => {
    try {
      setIsLoading(true);
      const workoutId = Math.floor(Math.random() * 1000000).toString();
      
      // Extract the numeric part of the distance
      const distance = parseInt(selectedWorkout.replace('m', ''));
      
      // Prepare the workout data
      const workoutData = {
        // workout_id: workoutId,
        distance: distance,
        // type: 'fixed_distance'
      };
      
      // Send the workout data to the backend
      // await axios.post('https://192.168.100.158:8000/admin/start-workout', workoutData);
      await axios.post('http://AdminA-RowAd-FP2GiWu4WFAf-104916363.ap-southeast-2.elb.amazonaws.com/admin/start-workout ', workoutData);
      
      // alert(`Started ${selectedWorkout} workout with ID: ${workoutId}`);
    } catch (error) {
      console.error('Error starting workout:', error);
      alert('Failed to start workout. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h1>Admin Dashboard</h1>
        <Link to="/" className="nav-link">← Back to Dashboard</Link>
      </div>

      <div className="admin-section">
        <h2>Start New Workout</h2>
        <div className="admin-card">
          <div className="workout-selection">
            <p>Select workout distance:</p>
            <div className="workout-buttons">
              <button 
                onClick={() => setSelectedWorkout('100m')} 
                className={`workout-button ${selectedWorkout === '100m' ? 'selected' : ''}`}
              >
                100m
              </button>
              <button 
                onClick={() => setSelectedWorkout('200m')} 
                className={`workout-button ${selectedWorkout === '200m' ? 'selected' : ''}`}
              >
                200m
              </button>
              <button 
                onClick={() => setSelectedWorkout('500m')} 
                className={`workout-button ${selectedWorkout === '500m' ? 'selected' : ''}`}
              >
                500m
              </button>
              <button 
                onClick={() => setSelectedWorkout('1000m')} 
                className={`workout-button ${selectedWorkout === '1000m' ? 'selected' : ''}`}
              >
                1000m
              </button>
            </div>
            <button 
              onClick={handleStartWorkout} 
              className="admin-button start-workout"
              disabled={isLoading}
            >
              {isLoading ? 'Starting...' : 'Start Workout'}
            </button>
          </div>
        </div>
      </div>

      <div className="admin-section">
        <h2>Current Session</h2>
        <div className="admin-card">
          <p>Time: {rowingData.time || '0'}s</p>
          <p>Distance: {rowingData.distance || '0'}m</p>
          <p>Power: {rowingData.powerWatts || '0'}W</p>
          <p>Stroke Rate: {rowingData.strokePerMinute || '0'} spm</p>
          <button onClick={handleClearCurrentSession} className="admin-button">
            Clear Current Session Data
          </button>
        </div>
      </div>

      <div className="admin-section">
        <h2>Previous Sessions</h2>
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Date</th>
              <th>Duration</th>
              <th>Distance</th>
              <th>Avg Power</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sessionData.map(session => (
              <tr key={session.id}>
                <td>{session.id}</td>
                <td>{session.date}</td>
                <td>{session.duration}</td>
                <td>{session.distance}</td>
                <td>{session.avgPower}</td>
                <td>
                  <button 
                    onClick={() => handleDeleteSession(session.id)}
                    className="admin-button delete-button"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="admin-section">
        <h2>System Settings</h2>
        <div className="admin-card">
          <p>WebSocket Connection: Active</p>
          <p>Data Storage: Local</p>
          <p>Version: 0.1.0</p>
        </div>
      </div>

      {/* <div className="admin-section">
        <h2>Direct MQTT Connection</h2>
        <div className="admin-card">
          <div className="mqtt-form">
            <div className="form-group">
              <label htmlFor="mqttEndpoint">MQTT Endpoint:</label>
              <input
                type="text"
                id="mqttEndpoint"
                value={mqttConfig.endpoint}
                onChange={(e) => setMqttConfig({...mqttConfig, endpoint: e.target.value})}
                placeholder="e.g., abc123def.iot.us-east-1.amazonaws.com"
              />
            </div>
            <div className="form-group">
              <label htmlFor="mqttClientId">Client ID:</label>
              <input
                type="text"
                id="mqttClientId"
                value={mqttConfig.clientId}
                onChange={(e) => setMqttConfig({...mqttConfig, clientId: e.target.value})}
              />
            </div>
            <div className="form-group">
              <label htmlFor="mqttTopic">Topic to Subscribe:</label>
              <input
                type="text"
                id="mqttTopic"
                value={mqttConfig.topic}
                onChange={(e) => setMqttConfig({...mqttConfig, topic: e.target.value})}
              />
            </div>
            <button
              onClick={mqttConnected ? handleMqttDisconnect : handleMqttConnect}
              className={`admin-button ${mqttConnected ? 'disconnect-button' : 'connect-button'}`}
            >
              {mqttConnected ? 'Disconnect from MQTT' : 'Connect to MQTT'}
            </button>
          </div>
          {mqttConnected && (
            <div className="mqtt-messages">
              <h3>MQTT Messages</h3>
              <div className="message-container">
                {mqttMessages.length === 0 ? (
                  <p>No messages received yet</p>
                ) : (
                  mqttMessages.map((msg, idx) => (
                    <div key={idx} className="message-item">
                      <span className="message-time">{msg.time}</span>
                      <pre className="message-content">{JSON.stringify(msg.payload, null, 2)}</pre>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div> */}

      <style jsx>{`
        .admin-container {
          padding: 20px;
          max-width: 1200px;
          margin: 0 auto;
        }
        .admin-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 30px;
        }
        .nav-link {
          padding: 10px 15px;
          background-color: #f0f0f0;
          border-radius: 5px;
          text-decoration: none;
          color: #333;
        }
        .admin-section {
          margin-bottom: 30px;
        }
        .admin-card {
          background-color: #f9f9f9;
          border-radius: 5px;
          padding: 15px;
          margin-bottom: 15px;
        }
        .admin-button {
          background-color: #4CAF50;
          border: none;
          color: white;
          padding: 8px 16px;
          text-align: center;
        }
        .disconnect-button {
          background-color: #f44336;
        }
        .connect-button {
          background-color: #2196F3;
        }
        .mqtt-form {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .form-group {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }
        .form-group input {
          padding: 8px;
          border: 1px solid #ddd;
          border-radius: 4px;
          width: 100%;
        }
        .mqtt-messages {
          margin-top: 20px;
          border-top: 1px solid #ddd;
          padding-top: 10px;
        }
        .message-container {
          height: 200px;
          overflow-y: auto;
          border: 1px solid #ddd;
          padding: 10px;
          border-radius: 4px;
          background-color: #f5f5f5;
        }
        .message-item {
          margin-bottom: 10px;
          padding-bottom: 10px;
          border-bottom: 1px solid #eee;
        }
        .message-time {
          font-size: 0.8em;
          color: #666;
        }
        .message-content {
          margin: 5px 0 0;
          white-space: pre-wrap;
          font-size: 0.9em;
          background-color: #fff;
          padding: 5px;
          border-radius: 3px;
          text-decoration: none;
          display: inline-block;
          font-size: 14px;
          margin: 4px 2px;
          cursor: pointer;
          border-radius: 4px;
        }
        .delete-button {
          background-color: #f44336;
        }
        .admin-table {
          width: 100%;
          border-collapse: collapse;
        }
        .admin-table th, .admin-table td {
          border: 1px solid #ddd;
          padding: 8px;
          text-align: left;
        }
        .admin-table th {
          background-color: #f2f2f2;
        }
        .admin-table tr:nth-child(even) {
          background-color: #f9f9f9;
        }
      `}</style>
    </div>
  );
};

export default AdminPage;
*/

// AdminPage is commented out - use AdminModernPage instead
const AdminPage = () => null;
export default AdminPage;