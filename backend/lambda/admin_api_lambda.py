import os
import sys
import json
import logging
import boto3
from awscrt import mqtt

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger()

# Add the parent directory to sys.path
parent_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, parent_dir)

# AWS IoT Core configuration
IOT_ENDPOINT = os.environ.get("IOT_ENDPOINT", "")
CLIENT_ID = "admin-api-lambda"
CERT_DIR = os.environ.get("CERT_DIR", "/var/task/certs")
PUB_TOPIC = "erg/actions"  # Default topic

# Try to load config if available
try:
    config_path = os.path.join(parent_dir, "config.json")
    if os.path.exists(config_path):
        with open(config_path) as f:
            config = json.load(f)
            PUB_TOPIC = config.get("SUB_TOPIC", PUB_TOPIC)
            logger.info(f"Loaded PUB_TOPIC from config: {PUB_TOPIC}")
except Exception as e:
    logger.warning(f"Could not load config.json: {str(e)}")

def initialize_mqtt_connection():
    """Initialize MQTT connection to AWS IoT Core"""
    try:
        from awsiot import mqtt_connection_builder
        
        # Define certificate paths
        cert_filepath = os.path.join(CERT_DIR, "erg-certificate.pem.crt")
        key_filepath = os.path.join(CERT_DIR, "erg-private.pem.key")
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

def health_check():
    """Handle health check request"""
    return {
        "statusCode": 200,
        "body": json.dumps({"status": "healthy", "service": "admin-api"}),
        "headers": {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*"
        }
    }

def start_workout(body):
    """Handle start workout request"""
    try:
        # Parse request body
        if not body:
            return {
                "statusCode": 400,
                "body": json.dumps({"error": "Missing request body"}),
                "headers": {"Content-Type": "application/json", "Access-Control-Allow-Origin": "*"}
            }
        
        # Extract distance parameter
        if "distance" not in body:
            return {
                "statusCode": 400,
                "body": json.dumps({"error": "Missing required parameter: distance"}),
                "headers": {"Content-Type": "application/json", "Access-Control-Allow-Origin": "*"}
            }
        
        distance = int(body["distance"])
        if distance <= 0:
            return {
                "statusCode": 400,
                "body": json.dumps({"error": "Distance must be greater than 0"}),
                "headers": {"Content-Type": "application/json", "Access-Control-Allow-Origin": "*"}
            }

        workout_id = body.get("workout_id", None)

        # Create message payload
        payload = {"distance": distance, "workout_id": workout_id}
        
        # Initialize MQTT connection
        mqtt_connection = initialize_mqtt_connection()
        if not mqtt_connection:
            return {
                "statusCode": 500,
                "body": json.dumps({"error": "Failed to connect to AWS IoT Core"}),
                "headers": {"Content-Type": "application/json", "Access-Control-Allow-Origin": "*"}
            }
        
        # Publish message
        logger.info(f"Publishing to {PUB_TOPIC}: {payload}")
        mqtt_connection.publish(
            topic=PUB_TOPIC,
            payload=json.dumps(payload),
            qos=mqtt.QoS.AT_LEAST_ONCE
        )
        
        # Disconnect
        disconnect_future = mqtt_connection.disconnect()
        disconnect_future.result()
        
        return {
            "statusCode": 200,
            "body": json.dumps({
                "status": "success",
                "message": f"Workout started with distance: {distance}m"
            }),
            "headers": {"Content-Type": "application/json", "Access-Control-Allow-Origin": "*"}
        }
        
    except ValueError:
        return {
            "statusCode": 400,
            "body": json.dumps({"error": "Invalid distance value"}),
            "headers": {"Content-Type": "application/json", "Access-Control-Allow-Origin": "*"}
        }
    except Exception as e:
        logger.error(f"Error starting workout: {str(e)}")
        return {
            "statusCode": 500,
            "body": json.dumps({"error": f"Failed to start workout: {str(e)}"}),
            "headers": {"Content-Type": "application/json", "Access-Control-Allow-Origin": "*"}
        }

def handler(event, context):
    """Lambda handler for Admin API"""
    logger.info(f"Received event: {json.dumps(event)}")
    
    # Extract path and HTTP method
    path = event.get("path", "")
    http_method = event.get("httpMethod", "")
    
    # Parse request body if present
    body = {}
    if "body" in event and event["body"]:
        try:
            body = json.loads(event["body"])
        except json.JSONDecodeError:
            return {
                "statusCode": 400,
                "body": json.dumps({"error": "Invalid JSON in request body"}),
                "headers": {"Content-Type": "application/json", "Access-Control-Allow-Origin": "*"}
            }
    
    # Route request to appropriate handler
    if path == "/" and http_method == "GET":
        return health_check()
    elif path == "/admin/start-workout" and http_method == "POST":
        return start_workout(body)
    else:
        return {
            "statusCode": 404,
            "body": json.dumps({"error": f"Not found: {path}"}),
            "headers": {"Content-Type": "application/json", "Access-Control-Allow-Origin": "*"}
        }