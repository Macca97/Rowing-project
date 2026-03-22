import json
import os
import boto3
import logging
from datetime import datetime, timezone, timedelta

### Function to calculate overall score for workout and return to PI.
### Input:
### event

logger = logging.getLogger()
logger.setLevel(logging.INFO)

CAMERA_DATA_DDB_TABLE = os.environ.get("CAMERA_DATA_DDB_TABLE")
MODEL_ID = os.environ.get("MODEL_ID")


def compose_prompt(workoutdata, camera_data):
    prompt = """
        PERSONA:
        You are a professional rowing coach and an expert on the best form and performance metrics for rowing.

        INPUT DATA FORMAT:
            ROWING MACHINE METRICS (DICT):
                stroke_rate: int (strokes per minute)
                pace: float (seconds per 500 meters)
                distance_goal: int (meters goal for workout)
                power: int (power in watts)
                time: float (overall time to complete goal workout)
                calories: int (calories burnt)

            CAMERA ANGLES DATA (DICT):
                back_angle: float (angle of hips between back and legs)
                elbow: float (avg angle of both elbows)
                knee_angle: float (avg angle of both knees)
                shoulder_tilt: float (avg angle of f)
                wrist_diff: float
        
        
        INSTRUCTIONS:
        You are given the task of evaluating the performance of a rower based on the data from a rowing machine as well as the angle data extracted from a camera watching the rowers form.
        Provide a score value as an integer from 0 to 100 with 0 being terrible and 100 being perfect. Use a normal distribution.
        The score should be firm and fair but never give a score of 100. As an example, really good metrics from an olympic gold medalist rower would be something along the lines of:

        EXCEPTIONAL ROWER - ROWING MACHINE METRICS:
            stroke_rate: 50
            pace: 70
            distance_goal: 100
            time: 13
            power: 400
        
        EXCEPTIONAL ROWER - CAMERA ANGLES DATA:
            Metric,	    Catch Position,	Drive Phase,	                     Finish Position,	     Recovery Phase
            Back Angle,     25-30°,	    Progressive opening to 100-110°,	    100-110°,	    Gradual return to 25-30°,
            Elbow Angle,	160-175°,	160-140° (early drive),	                90-100°,	    Progressive extension to 160-175°,
            Knee Angle,	    55-65°,	    Progressive extension to 175-180°,	    175-180°,	    Gradual flexion to 55-65°,
            Shoulder Tilt, 	0-5°,	    0-5°,	                                0-5°,	                0-5°
            Wrist Diff,	    0-2°,	    0-2°,	                                0-2°,	                0-2°


        Coaching Instructions for Perfect Form
        Catch Position
        "Establish a strong catch position with your back angled forward at approximately 25-30 degrees. Keep your elbows extended but not locked at about 170 degrees. Your knees should be compressed to about 60 degrees. Maintain level shoulders with minimal tilt and keep your wrists flat and even."

        Drive Phase
        "Initiate the drive with your legs while maintaining your back angle and arm position. As your legs approach extension, begin opening your back angle progressively to about 110 degrees. Only after your back has swung open should you begin bending your elbows to bring the handle to your body. Maintain level shoulders throughout."

        Finish Position
        "At the finish, your legs should be fully extended at about 180 degrees, your back should be reclined at 100-110 degrees, and your elbows bent to approximately 90-100 degrees. Keep your shoulders level and wrists even as you draw the handle to your lower ribs."

        Recovery Phase
        "Begin the recovery by extending your arms fully, then pivot forward from the hips to about 45-60 degrees before breaking your knees. Maintain this sequential movement to slide forward to the catch position. Keep your shoulders level and wrists aligned throughout the recovery."

        Key Technical Focus Points
        "Focus on maintaining perfect symmetry with even shoulder height and identical wrist positions throughout the stroke. The difference between your wrist heights should never exceed 2 degrees. This symmetry is crucial for efficient power transfer and injury prevention."

        "The coordination of your body segments should follow the sequence: legs-back-arms for the drive and arms-back-legs for the recovery. This timing is what separates elite rowers from the rest."

        OUTPUT FORMAT:
        Provide output as JSON in the following structure.
        ONLY PROVIDE A JSON STRING OUTPUT IN THE FOLLOWING FORMAT. DO NOT INCLUDE ANYTHING ELSE IN THE RESPONSE, STRICTLY THE JSON STRING RESPONSE. NO MARKDOWN JSON WRAPPER.

        {
            "score" : <score int>
        }

    """

    prompt += f"""
        ROWING MACHINE METRICS:
        {workoutdata}

        CAMERA ANGLES DATA:
        {camera_data}
    """

    return prompt

"""
    INPUT SCHEMA:
    {
        "event": {
            "workout": {
                "player_id_name": "Player 1"/"Player 2",
                "time": <float>,
                "stoke_rate": <int>,
                "pace": <int>,
                "distance_goal": <int>,
                "power": <int>
            }
        }        
    }

"""


def lambda_handler(event, context):

    # Extract current metrics from the event
    # body = event.get("body")
    workoutdata =  event.get("workout")
    player_id = workoutdata.get("player_id_name")

    try:
        if player_id == "Player 1":
            camera_player_id = "row1"
        else:
            camera_player_id = "row0"

        logger.info("Player ID: " + str(camera_player_id))
    
    except Exception as e:
        logger.info(f"Exception caught: Trying to get playerID: {str(e)}")

    # Extract start and end timestamp for workout
    try:
        time = workoutdata.get("time")
        end_time = datetime.fromisoformat(workoutdata.get("timestamp").replace('Z', '+00:00'))
        start_time = end_time - timedelta(seconds=float(time))

        # Format with Z instead of +00:00
        start_iso = start_time.isoformat().replace('+00:00', 'Z')
        end_iso = end_time.isoformat().replace('+00:00', 'Z')

        logger.info("Start Time: " + str(start_iso) + " End Time: " + str(end_iso))

    except Exception as e:
        logger.info(f"Exception caught: Trying to get tim: {str(e)}")

    # Query DynamoDB for camera data
    camera_data = []
    try:
        dynamo = boto3.resource("dynamodb")
        table = dynamo.Table(CAMERA_DATA_DDB_TABLE)

        camera_data = table.query(
            IndexName="SessionTimestampIndex",
            ExpressionAttributeNames={"#s" : "session", "#t": "timestamp"},
            KeyConditionExpression="#s = :session AND #t BETWEEN :start_time AND :end_time",
            ExpressionAttributeValues={
                ":session": camera_player_id,
                ":start_time": start_iso,
                ":end_time": end_iso
            }
        )
        logger.info("Full dynamo response: " + str(camera_data))
        camera_data = camera_data.get("Items")

        logger.info("Camera Data: " + str(camera_data))

    except Exception as e:
        logger.info(f"Exception caught: Trying to query DynamoDB: {str(e)}")

    # Put together prompt

    prompt = compose_prompt(workoutdata, camera_data)

    logger.info("Full Prompt: " + str(prompt))

    # Request response from bedrock

    bedrock = boto3.client("bedrock-runtime", region_name="us-west-2")

    bedrock_response = bedrock.converse(
        modelId=MODEL_ID,
        system= [{
            "text" : """
                    ONLY PROVIDE A JSON STRING OUTPUT IN THE FOLLOWING FORMAT. DO NOT INCLUDE ANYTHING ELSE IN THE RESPONSE, STRICTLY THE JSON STRING RESPONSE. NO MARKDOWN JSON WRAPPER.

                    {
                        "score" : <score int>
                    }    
                    """
        }],
        messages=[
            {
                "role": "user",
                "content": [{"text": prompt}]
            }
        ]
    )

    logger.info("Bedrock Response: " + str(bedrock_response))


    # Return to PI
    response_json = bedrock_response['output']['message']['content'][0]['text']

    try:
        score = json.loads(response_json)['score']
    except Exception as e:
        logger.info(f"Exception caught: Trying to parse response: {str(e)}")
        score = 0

    notes = []
    if not camera_data:
        notes.append("No camera data found for this workout")

    if not workoutdata: 
        notes.append("No workout data found for this workout")

    return {
        'statusCode': 200,
        'body': json.dumps({"score" : score, "notes": notes})
    }


# body = {
#     "workout": {
#       "player_id_name": "Player 1",
#       "distance_goal": 100,
#       "time": "32.4",
#       "stroke_rate": "28",
#       "power": "185",
#       "pace": "2:05.3",
#       "calories": "156"
#     }
# }

# print(lambda_handler({"body": body}, None))