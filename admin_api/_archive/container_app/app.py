# row/infrastructure/admin_api_container/app.py
import os
import sys
import json
import logging
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
from awscrt import mqtt

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger()

# AWS IoT Core configuration
IOT_ENDPOINT = os.environ.get("IOT_ENDPOINT", "")
CLIENT_ID = "admin-api-fargate"
CERT_DIR = os.environ.get("CERT_DIR", "certs")
PUB_TOPICS = os.environ.get("PUB_TOPICS").split(",") if os.environ.get("PUB_TOPICS") else ["erg1/actions", "erg2/actions"]

# Create FastAPI app
app = FastAPI(title="Rowing Admin API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def initialize_mqtt_connection():
    """Initialize MQTT connection to AWS IoT Core"""
    try:
        from awsiot import mqtt_connection_builder
        
        # Define certificate paths
        cert_filepath = os.path.join(CERT_DIR, "erg1-certificate.pem.crt")
        key_filepath = os.path.join(CERT_DIR, "erg1-private.pem.key")
        ca_filepath = os.path.join(CERT_DIR, "AmazonRootCA1.pem")
        
        # Check if certificate files exist
        for file_path in [cert_filepath, key_filepath, ca_filepath]:
            if not os.path.exists(file_path):
                logger.error(f"Certificate file not found: {file_path}")
                return None
        
        # Create MQTT connection
        mqtt_connection = mqtt_connection_builder.mtls_from_path(
            endpoint=IOT_ENDPOINT,
            cert_filepath=cert_filepath,
            pri_key_filepath=key_filepath,
            client_id=CLIENT_ID,
            ca_filepath=ca_filepath,
            http_proxy_options=None,
        )
        
        # Connect
        connect_future = mqtt_connection.connect()
        connect_result = connect_future.result()
        logger.info(f"Connected to AWS IoT Core: {connect_result}")
        
        return mqtt_connection
        
    except Exception as e:
        logger.error(f"Failed to connect to AWS IoT Core: {str(e)}")
        return None

# Define request model
class WorkoutRequest(BaseModel):
    distance: int
    workout_id: Optional[str] = None
    player1Id: Optional[str] = None
    player2Id: Optional[str] = None

@app.get("/")
async def health_check():
    """Health check endpoint"""
    logger.info("Health check called")
    return {"status": "healthy", "service": "admin-api"}

@app.post("/admin/start-workout")
async def start_workout(workout: WorkoutRequest):
    """Start a workout with specified parameters"""
    logger.info("start workout request")
    try:
        distance = workout.distance
        workout_id = workout.workout_id
        player1Id = workout.player1Id
        player2Id = workout.player2Id

        if distance <= 0:
            raise HTTPException(status_code=400, detail="Distance must be greater than 0")
        
        # Create message payload
        payloads = [
            {"distance": distance, "workout_id": workout_id, "playerId": player1Id},
            {"distance": distance, "workout_id": workout_id, "playerId": player2Id}
        ]
        
        # Initialize MQTT connection
        mqtt_connection = initialize_mqtt_connection()
        if not mqtt_connection:
            raise HTTPException(status_code=500, detail="Failed to connect to AWS IoT Core")
        
        # Publish message to both topics
        for i,topic in enumerate(PUB_TOPICS):
            logger.info(f"Publishing to {topic}: {payloads[i]}")
            mqtt_connection.publish(
                topic=topic,
                payload=json.dumps(payloads[i]),
                qos=mqtt.QoS.AT_LEAST_ONCE
            )
        
        # Disconnect
        disconnect_future = mqtt_connection.disconnect()
        disconnect_future.result()
        
        return {
            "status": "success",
            "message": f"Workout started with distance: {distance}m"
        }
        
    except Exception as e:
        logger.error(f"Error starting workout: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to start workout: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8080)
