# Backend Connection Guide

This document outlines how the rowing dashboard frontend connects to the backend, including expected data schemas and API endpoints.

## Connection Method

The frontend uses WebSocket connections to receive real-time rowing data from the backend.

### WebSocket Endpoint

The production WebSocket endpoint is:

```
<your-websocket-api-endpoint>
```

For local development, you can uncomment the local WebSocket connection in `/src/WebSocketHandler.jsx`:

```javascript
// ws.current = new WebSocket('ws://localhost:8765');
```

## Data Schema

The frontend expects the following data structure from the WebSocket messages:

```javascript
{
  // Required fields
  player_id: Number,          // 1 or 2, identifies which rower this data belongs to
  time: Number,               // Elapsed time in seconds
  distance: Number,           // Distance traveled in meters
  stroke_rate: Number,        // Strokes per minute
  power: Number,              // Power output in watts
  pace: Number,               // 500m split time in seconds
  calories: Number,           // Calories burned
  
  // Optional fields
  power_curve: String,        // Comma-separated values of force curve points
  distance_goal: Number,      // Target distance for the workout in meters
  workout_id: String/Number,  // Unique identifier for the current workout
  workoutstatus: Number       // Workout status indicator (0 = not started, 1 = in progress, 2 = finished)
}
```

### Data Field Details

#### Required Fields

- **player_id**: Identifies which rower the data belongs to (1 or 2). Defaults to 1 if not provided.
- **time**: Elapsed workout time in seconds.
- **distance**: Distance rowed in meters.
- **stroke_rate**: Current strokes per minute.
- **power**: Current power output in watts.
- **pace**: Current 500m split time in seconds.
- **calories**: Total calories burned during the workout.

#### Optional Fields

- **power_curve**: A comma-separated string of force values representing the stroke force curve. This is converted to an array of numbers in the frontend.
- **distance_goal**: The target distance for the workout in meters. Defaults to 500m if not provided.
- **workout_id**: A unique identifier for the current workout.
- **workoutstatus**: Indicates the status of the workout: 
  - 0: Not started or reset
  - 1: In progress
  - 2: Finished

## WebSocket Message Handling

When the frontend receives a message from the WebSocket, it processes the data as follows:

1. Parses the JSON message
2. Extracts the player_id (defaults to 1 if not provided)
3. Transforms the data to match the frontend's internal structure
4. Updates the RowingDataContext with the new data

## Example Message

Here's an example of a valid WebSocket message that the frontend can process:

```json
{
  "player_id": 1,
  "time": 65.3,
  "distance": 250.5,
  "stroke_rate": 28,
  "power": 180,
  "pace": 120.5,
  "calories": 48.2,
  "power_curve": "10,45,95,140,165,152,120,85,42,15,5",
  "distance_goal": 1000,
  "workout_id": "workout_12345",
  "workoutstatus": 1
}
```

## Race Data

For the race view to work properly, the backend should send data for both rowers (player_id 1 and player_id 2) with appropriate distance values. The race track component uses the distance values to show relative positions of the rowers.

## Admin Controls

The Admin page allows configuring race parameters like:

1. Setting the race distance
2. Selecting active rowers
3. Starting/stopping races
4. Resetting race data

These configurations are currently maintained in the frontend state. If you want to implement backend controls for race administration, additional endpoints would be required.

## Simulated Data

If no real data is received from the backend, some components (like the race track) will simulate data for demonstration purposes. This behavior can be disabled by ensuring consistent data flow from the backend.

## Error Handling

The WebSocket connection includes automatic reconnection logic. If the connection is lost, the frontend will attempt to reconnect every 2 seconds.

---

This documentation is based on the frontend code as of May 2024. If you make changes to the backend data structure, ensure you update the frontend's WebSocketHandler.jsx and RowingDataContext.jsx files accordingly.