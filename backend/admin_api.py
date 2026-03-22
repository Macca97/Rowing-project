import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import json
import asyncio
import logging
from awscrt import http, auth, mqtt
from awsiot import mqtt_connection_builder

# Set up logging
logger = logging.getLogger("admin_api")
logger.setLevel(logging.INFO)
handler = logging.StreamHandler()
formatter = logging.Formatter("%(asctime)s - %(name)s - %(levelname)s - %(message)s")
handler.setFormatter(formatter)
logger.addHandler(handler)

app = FastAPI()

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Update this in production to specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize AWS IoT Client
# Get endpoint from environment variable or use a default for development
IOT_ENDPOINT = os.environ.get(
    "IOT_ENDPOINT", ""
)
CLIENT_ID = "admin-api-" + os.urandom(4).hex()

# Get certificate directory from environment or default to local path
CERT_DIR = os.environ.get("CERT_DIR", "backend/certs")

# Define certificate paths
cert_filepath = os.path.join(CERT_DIR, "erg-certificate.pem.crt")
key_filepath = os.path.join(CERT_DIR, "erg-private.pem.key")
ca_filepath = os.path.join(CERT_DIR, "AmazonRootCA1.pem")

# Initialize MQTT connection in Lambda context
mqtt_connection = None

# Topic for publishing commands - matches the subscription in server.py
PUB_TOPIC = "erg/actions"  # Default topic

# Try to load config if available
try:
    with open(os.path.join(os.path.dirname(__file__), "config.json")) as f:
        config = json.load(f)
        PUB_TOPIC = config.get("SUB_TOPIC", PUB_TOPIC)
        logger.info(f"Loaded PUB_TOPIC from config: {PUB_TOPIC}")
except Exception as e:
    logger.warning(f"Could not load config.json: {str(e)}")

@app.on_event("startup")
async def startup_event():
    """Initialize MQTT connection on startup"""
    global mqtt_connection
    
    # Skip connection in Lambda environment (will be initialized per request)
    if os.environ.get("AWS_LAMBDA_FUNCTION_NAME"):
        logger.info("Running in Lambda environment, skipping startup connection")
        return
        
    try:
        mqtt_connection = mqtt_connection_builder.mtls_from_path(
            endpoint=IOT_ENDPOINT,
            cert_filepath=cert_filepath,
            pri_key_filepath=key_filepath,
            client_id=CLIENT_ID,
            ca_filepath=ca_filepath,
            http_proxy_options=None,
        )
        
        connect_future = mqtt_connection.connect()
        connect_result = connect_future.result()
        logger.info(f"Connected to AWS IoT Core: {connect_result}")
    except Exception as e:
        logger.error(f"Failed to connect to AWS IoT Core: {str(e)}")

@app.get("/")
async def root():
    """Health check endpoint"""
    return {"status": "healthy", "service": "admin-api"}

@app.post("/admin/start-workout")
async def start_workout(workout: dict):
    """
    Start a workout with specified parameters

    Expects JSON with:
    - distance: int (distance in meters)
    """
    logger.info(f"Received workout request: {workout}")
    try:
        # Validate input
        if "distance" not in workout:
            raise HTTPException(
                status_code=400, detail="Missing required parameter: distance"
            )

        distance = int(workout["distance"])
        logger.info(f"Parsed distance: {distance}")
        if distance <= 0:
            raise HTTPException(
                status_code=400, detail="Distance must be greater than 0"
            )

        # Create message payload matching the expected format in on_message_received
        payload = {"distance": distance}
        
        # Check if we're in Lambda environment and need to initialize connection
        global mqtt_connection
        if os.environ.get("AWS_LAMBDA_FUNCTION_NAME") and not mqtt_connection:
            logger.info("Initializing MQTT connection in Lambda environment")
            try:
                mqtt_connection = mqtt_connection_builder.mtls_from_path(
                    endpoint=IOT_ENDPOINT,
                    cert_filepath=cert_filepath,
                    pri_key_filepath=key_filepath,
                    client_id=CLIENT_ID,
                    ca_filepath=ca_filepath,
                    http_proxy_options=None,
                )
                
                connect_future = mqtt_connection.connect()
                connect_result = connect_future.result()
                logger.info(f"Connected to AWS IoT Core in Lambda: {connect_result}")
            except Exception as e:
                logger.error(f"Failed to connect to AWS IoT Core in Lambda: {str(e)}")
                raise HTTPException(
                    status_code=500, detail=f"Failed to connect to IoT Core: {str(e)}"
                )

        # Publish to MQTT topic
        logger.info(f"Publishing workout start command to {PUB_TOPIC}: {payload}")
        try:
            mqtt_connection.publish(
                topic=PUB_TOPIC, 
                payload=json.dumps(payload), 
                qos=mqtt.QoS.AT_LEAST_ONCE
            )
            return {
                "status": "success",
                "message": f"Workout started with distance: {distance}m",
            }
        except Exception as e:
            logger.error(f"Error publishing message: {str(e)}")
            raise HTTPException(
                status_code=500, detail=f"Failed to publish message: {str(e)}"
            )

    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid distance value")
    except Exception as e:
        logger.error(f"Error starting workout: {str(e)}")
        raise HTTPException(
            status_code=500, detail=f"Failed to start workout: {str(e)}"
        )

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
    )