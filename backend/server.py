import asyncio
import json
import random  # For demo data generation
import os
import uuid
from awscrt import http, auth, mqtt
from awsiot import mqtt_connection_builder
import websockets.client
from decimal import Decimal
import logging
from logging.handlers import RotatingFileHandler
import time
import datetime
import graphql

from pyrow import pyrow

import requests

save_to_ddb_url = os.environ.get("SAVE_TO_DDB_URL", "")
ddb_headers = {
    "Content-Type": "application/json"
}

# Global variables for workout tracking
current_workout_id = None
current_distance_goal = None


data_points = []
mqtt_connection = None
player_id = None
player_id_name = None

API_KEY = os.environ.get("API_KEY", "")



# Load configuration from config.json file
with open("config.json", "r") as f:
    config = json.load(f)
    sub_topic = config["SUB_TOPIC"]              # Topic to subscribe for commands
    pub_topic = config["PUB_TOPIC"]              # Topic to publish rowing data
    mqtt_cert_filepath = config["MQTT_CERT_FILEPATH"]
    mqtt_pri_key_filepath = config["MQTT_PRI_KEY_FILEPATH"]
    ca_filepath = config["CA_FILEPATH"]
    aws_iot_endpoint = config["AWS_IOT_ENDPOINT"]
    aws_iot_client_id_prefix = config["AWS_IOT_CLIENT_ID_PREFIX"]
    WEBSOCKET_API_ENDPOINT = config["WEBSOCKET_API_ENDPOINT"]  # WebSocket API endpoint
    player_id_name = config["PLAYER_ID"]              # Unique identifier for the rower

erg_state = [
    "Error",
    "Ready",
    "Idle",
    "Have ID",
    "N/A",
    "In Use",
    "Pause",
    "Finished",
    "Manual",
    "Offline",
]

stroke_state = [
    "Wait for min speed",
    "Wait for acceleration",
    "Drive",
    "Dwelling",
    "Recovery",
]

workout_state = [
    "Waiting begin",
    "Workout row",
    "Countdown pause",
    "Interval rest",
    "Work time inverval",
    "Work distance interval",
    "Rest end time",
    "Rest end distance",
    "Time end rest",
    "Distance end rest",
    "Workout end",
    "Workout terminate",
    "Workout logged",
    "Workout rearm",
]


def setup_logger():
    """Configure and return a logger for the rowing server"""
    global logger
    logger = logging.getLogger("rowing_server")
    logger.setLevel(logging.DEBUG)

    # Create console handler
    console_handler = logging.StreamHandler()
    console_handler.setLevel(logging.INFO)

    # Set formatter for logs
    log_format = "%(asctime)s - %(levelname)s - %(funcName)s - %(lineno)d - %(message)s"
    formatter = logging.Formatter(log_format)
    console_handler.setFormatter(formatter)

    # Add handler to the logger
    logger.addHandler(console_handler)

    return logger


def connection_setup():
    """Set up and return an MQTT connection to AWS IoT Core"""
    global mqtt_connection
    endpoint = aws_iot_endpoint
    client_id = aws_iot_client_id_prefix + str(uuid.uuid4())

    # Create MQTT connection using certificate-based authentication
    mqtt_connection = mqtt_connection_builder.mtls_from_path(
        endpoint=endpoint,
        cert_filepath=mqtt_cert_filepath,
        pri_key_filepath=mqtt_pri_key_filepath,
        client_id=client_id,
        ca_filepath=ca_filepath,
        http_proxy_options=None,
    )

    return mqtt_connection


def set_workout(distance, split, workout_id):
    """Configure a new workout on the rowing machine
    
    Args:
        distance: Target distance in meters
        split: Split time in seconds
        workout_id: Optional workout identifier
    """
    global erg
    global current_workout_id
    global current_distance_goal
    global player_id

    # Use provided workout ID or generate a new one
    

class DecimalEncoder(json.JSONEncoder):
    """Custom JSON encoder to handle Decimal values for DynamoDB compatibility"""
    def default(self, obj):
        if isinstance(obj, float):
            return Decimal(str(obj))
        return super(DecimalEncoder, self).default(obj)


# This commented-out websocket_handler function has been replaced by the main function


def on_message_received(topic, payload, dup, qos, retain, **kwargs):
    global player_id
    global erg
    global current_distance_goal
    """Callback function for MQTT message reception
    
    Processes incoming messages from the subscribed MQTT topic and sets up workouts
    based on the received commands.
    """
    logger.debug("Received message from topic '{}': {}".format(topic, payload))
    command = json.loads(payload)
    
    if topic == sub_topic:
        distance = command["distance"]
        workout_id = command["workout_id"]
        player_id = command["playerId"]

        logger.info(f"Setting up workout id {workout_id} for player {player_id} with distance: {distance}m")

        # set_workout(distance=distance, split=100, workout_id=workout_id)
        if not workout_id:
            current_workout_id = str(uuid.uuid4())
        else:
            current_workout_id = workout_id

        current_distance_goal = distance
        
        # reset_resp = erg.reset()
        # erg.send(["CSAFE_GOIDLE_CMD"])

        # logger.info(F"resetting erg: {reset_resp}")
        
        time.sleep(1)
        erg.set_workout(distance=distance, split=100)
        time.sleep(.5)
        erg.send(["CSAFE_GOINUSE_CMD"])
        logger.info(
            f"New workout started - ID: {current_workout_id}, Distance Goal: {current_distance_goal}"
        )

        logger.debug(f"Command received: {command}")


def get_workoutdata(monitor_data, workout_id, workout_state, distance_goal, force=None):
    global player_id_name
    """Create a structured workout data object from rowing monitor data
    
    Args:
        monitor_data: Data from the rowing machine monitor
        workout_id: Unique identifier for the workout
        workout_state: Current state of the workout
        distance_goal: Target distance in meters
        force: Optional force curve data points
        
    Returns:
        Dictionary containing formatted workout data
    """
    if workout_id is None:
        workout_id = str(uuid.uuid4())
    
    return {
        "timestamp": datetime.datetime.now(tz=datetime.timezone.utc).isoformat(),
        "player_id": player_id, 
        "player_id_name": player_id_name,
        "workout_id": workout_id,
        "distance_goal": distance_goal if distance_goal is not None else 0,
        "time": str(monitor_data["time"]),
        "distance": str(monitor_data["distance"] if monitor_data["distance"] is not None else distance_goal),
        "stroke_rate": str(monitor_data["spm"]),
        "power": str(monitor_data["power"]),
        "pace": str(monitor_data["pace"]),
        "calories": str(monitor_data["calories"]),
        "workoutstatus": workout_state,
    }


async def main():
    """Main application function that handles the rowing data collection and transmission
    
    This function:
    1. Sets up logging and MQTT connection
    2. Subscribes to the command topic
    3. Connects to the WebSocket API
    4. Monitors the rowing machine and sends data to both WebSocket and DynamoDB
    """
    global erg
    global current_workout_id
    global current_distance_goal
    global player_id
    global player_id_name 
    
    # Initialize logging
    logger = setup_logger()

    # Set up and connect to MQTT
    mqtt_connection = connection_setup()
    connect_future = mqtt_connection.connect()
    connect_future.result()
    logger.info(f"Connected to AWS IoT Core: {connect_future.result()}")

    # Subscribe to the command topic
    logger.info(f"Subscribing to topic '{sub_topic}'...")
    subscribe_future, packet_id = mqtt_connection.subscribe(
        topic=sub_topic, 
        qos=mqtt.QoS.AT_LEAST_ONCE, 
        callback=on_message_received
    )

    subscribe_result = subscribe_future.result()
    logger.info(f"Subscribed with {str(subscribe_result['qos'])}")

    # Main processing loop - continuously monitor and transmit rowing data
    from websockets.asyncio.client import connect

    # Connect to WebSocket API
    async with connect(WEBSOCKET_API_ENDPOINT) as websocket:
        logger.info(f"Connected to WebSocket API: {WEBSOCKET_API_ENDPOINT}")
            
        while True:
            try:
    
                
                # Get initial workout state and monitor data
                workout = erg.get_workout()
                logger.info(workout)
                
                if workout["state"] in [11, 12, 13]:
                    logger.info('resetting...')
                    # erg.reset()
                    erg.send(["CSAFE_RESET_CMD","CSAFE_GOFINISHED_CMD","CSAFE_GOREADY_CMD"])
                    time.sleep(1)
                else:
                    logger.info("Waiting for workout to start...")
                    # Get initial monitor data and create workout data object
                    monitor = erg.get_monitor()
                    workoutdata = get_workoutdata(
                        monitor_data=monitor,
                        workout_state=workout["state"],
                        workout_id=current_workout_id,
                        distance_goal=current_distance_goal,
                    )

                    # Send initial data to WebSocket clients
                    await websocket.send(
                        json.dumps({"action": "sendData", "message": workoutdata})
                    )

                # Wait for workout to start - states 0,7-13 are non-active workout states
                while workout["state"] in [0, 7, 8, 9, 10]:
                    logger.info(workout)
                    if workout['status'] == 7:
                        erg.send(["CSAFE_GOREADY_CMD"])
                        time.sleep(0.25)
                # 11, 12, 13]:
                    try:
                        if workout["state"] == 10: # workout finished
                            # reset = erg.reset()
                            logger.info("Sending request to get score")
                            # Call api for score
                            headers = {
                                "x-api-key" : API_KEY,
                                "Content-Type" : "application/json"
                            }
                            logger.info(json.dumps(workoutdata))
                            response = requests.post(
                                url=os.environ.get("SCORE_API_URL", ""),
                                headers=headers,
                                data=json.dumps({"workout": workoutdata})
                            )

                            logger.info(response.json())

                            score = json.loads(response.json().get("body")).get("score")
                            workoutdata['score'] = int(score)

                            logger.info(workoutdata)
                            graphql.register_workout(
                                appsync_url=os.environ.get("APPSYNC_URL", ""),
                                workout=workoutdata
                            )

                            logger.info(f'will keep sending and wait for next')
                        

                        # Send empty data to websocket while waiting for workout to start if workout has been started from frontend
                        logger.info(f"starting for distance {current_distance_goal}")
                        if current_distance_goal and workout["state"] == 0:
                            standby_message = {
                                "timestamp": datetime.datetime.now().isoformat(),
                                "player_id": player_id,
                                "workout_id": current_workout_id,
                                "distance_goal": current_distance_goal,
                                "time": 0,
                                "distance": current_distance_goal,
                                "stroke_rate": 0,
                                "power": 0,
                                "pace": 0,
                                "calories": 0,
                                "workoutstatus": workout["state"],
                                "standby" : True,
                                "player_id_name": player_id_name,
                            }
                            await websocket.send(
                                json.dumps({"action": "sendData", "message": standby_message})
                            )
                            time.sleep(0.25)
                        
                        # if workout['state'] in [11, 12, 13]:
                        #     erg.send(["GO"])

                        workout = erg.get_workout()
                        logger.info(f"Current workout state: {workout_state[workout['state']]}: {workout['state']}")
                        time.sleep(0.25)
                    except Exception as e:
                        logger.error(f"Error in pre-workout data loop: {e}")
                        break

                
                logger.info("Workout ready to start")    
                # Main workout data collection loop - state 1 is active rowing
                while workout["state"] == 1:
                    
                    try:
                        logger.info(f"Active workout - state: {workout_state[workout['state']]}")
                        
                        # Get force plot data which includes stroke state
                        forceplot = erg.get_force_plot()
                        logger.info(f"Current stroke state: {stroke_state[forceplot['strokestate']]}")
                        
                        # Wait for drive phase (state 2) while collecting data

                        # Collect data during non-drive phases (recovery, waiting for acceleration, etc.)
                        while forceplot["strokestate"] != 2 and workout["state"] == 1:
                            logger.info(workout)
                            try:
                                logger.info(f"Pre-drive phase: {stroke_state[forceplot['strokestate']]}")
                                
                                # Get latest data from rowing machine
                                forceplot = erg.get_force_plot()
                                monitor = erg.get_monitor()
                                
                                # Format workout data
                                workoutdata = get_workoutdata(
                                    monitor_data=monitor,
                                    workout_state=workout["state"],
                                    workout_id=current_workout_id,
                                    distance_goal=current_distance_goal,
                                )
                                logger.info(f"Current metrics: {workoutdata['power']}W, {workoutdata['stroke_rate']}SPM")
                                
                                # Save data to DynamoDB
                                # try:
                                #     payload = {"operation": "save", "data": workoutdata}
                                #     response = requests.post(save_to_ddb_url, json=payload, headers=ddb_headers)
                                #     response.raise_for_status()
                                #     logger.debug(f"Data saved to DynamoDB: {response.status_code}")
                                # except requests.exceptions.HTTPError as err:
                                #     logger.error(f"HTTP Error: {err}")
                                #     if 'response' in locals() and response.text:
                                #         logger.error(f"Response content: {response.text}")
                                # except (requests.exceptions.ConnectionError, 
                                #         requests.exceptions.Timeout, 
                                #         requests.exceptions.RequestException) as err:
                                #     logger.error(f"Request Error: {err}")
                                # except json.JSONDecodeError as err:
                                #     logger.error(f"JSON Error: {err}")

                                # Send data to WebSocket clients
                                await websocket.send(json.dumps({"action": "sendData", "message": workoutdata}))

                                # Check if workout state has changed
                                try:
                                    workout = erg.get_workout()
                                    time.sleep(0.5)  # Throttle data collection rate
                                except Exception as e:
                                    logger.error(f"Error getting workout: {e}")
                                    continue
                            except Exception as e:
                                logger.error(f"Error during pre-drive phase: {e}")
                                continue
                            

                        # Record force data during the drive phase (stroke state 2)
                        # This captures the power curve during the active pull
                        force = forceplot["forceplot"]  # Initial force data at start of drive
                        monitor = erg.get_monitor()     # Get monitor data for start of stroke
                        
                        # Loop during drive phase to collect complete force curve
                        while forceplot["strokestate"] == 2:  # While in drive phase
                            logger.info(f"Drive phase - collecting force data")
                            
                            # Update monitor data during drive
                            monitor = erg.get_monitor()
                            workoutdata = get_workoutdata(
                                monitor_data=monitor,
                                workout_id=current_workout_id,
                                workout_state=workout["state"],
                                distance_goal=current_distance_goal,
                            )
                            
                            # Get and append force plot data points
                            forceplot = erg.get_force_plot()
                            force.extend(forceplot["forceplot"])

                        # Capture final force data points as stroke transitions out of drive phase
                        forceplot = erg.get_force_plot()
                        force.extend(forceplot["forceplot"])

                        # Create complete workout data with power curve after stroke completion
                        workoutdata = get_workoutdata(
                            monitor_data=monitor,
                            workout_id=current_workout_id,
                            workout_state=workout["state"],
                            distance_goal=current_distance_goal,
                        )
                        
                        # Add the power curve data to the workout data
                        power_curve = ",".join([str(f) for f in force])
                        workoutdata["power_curve"] = power_curve
                        
                        logger.info(f"Completed stroke with power: {workoutdata['power']}W")

                        # # Save complete stroke data with power curve to DynamoDB
                        # try:
                        #     payload = {
                        #         "operation": "save",
                        #         "data": workoutdata
                        #     }
                            
                        #     logger.info("Saving complete stroke data with power curve")
                        #     response = requests.post(save_to_ddb_url, json=payload, headers=ddb_headers)
                        #     response.raise_for_status()
                        #     logger.info(f"Stroke data saved successfully: {response.status_code}")
                            
                        # except requests.exceptions.HTTPError as err:
                        #     logger.error(f"HTTP Error saving stroke data: {err}")
                        #     if 'response' in locals() and response.text:
                        #         logger.error(f"Response content: {response.text}")
                                
                        # except (requests.exceptions.ConnectionError, 
                        #         requests.exceptions.Timeout, 
                        #         requests.exceptions.RequestException) as err:
                        #     logger.error(f"Network error saving stroke data: {err}")
                            
                        # except json.JSONDecodeError as err:
                        #     logger.error(f"JSON decode error: {err}")
                        #     if 'response' in locals():
                        #         logger.error(f"Response text: {response.text}")

                        # Send complete stroke data to WebSocket clients
                        await websocket.send(
                            json.dumps({"action": "sendData", "message": workoutdata})
                        )
                        
                        # Check for workout state changes
                        workout = erg.get_workout()
                    except Exception as e:
                        logger.error(f"Error during drive phase: {e}")
                        continue
                time.sleep(0.5)
            except Exception as e:
                logger.error(f"Error in main loop: {e}")
                continue


if __name__ == "__main__":
    # Find and connect to available rowing machines
    ergs = list(pyrow.find())
    print(f"Found {len(ergs)} rowing machines")
    
    if len(ergs) == 0:
        exit("No rowing machines found. Please connect a Concept2 rowing machine.")
    
    # Connect to the first available rowing machine
    erg = pyrow.pyrow(ergs[0])
    print(f"Connected to rowing machine: {ergs[0]}")
    
    # Start the main application
    print("Starting rowing data server...")
    asyncio.run(main())
