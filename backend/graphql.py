from urllib.request import Request, urlopen
from urllib.error import HTTPError
import json
import logging
import aws_sign_v4
import logging
from datetime import datetime


logger = logging.getLogger("rowing_server")
logger.setLevel(logging.DEBUG)

# Create console handler
console_handler = logging.StreamHandler()
console_handler.setLevel(logging.DEBUG)

# Set formatter for logs
log_format = "%(asctime)s - %(levelname)s - %(funcName)s - %(lineno)d - %(message)s"
formatter = logging.Formatter(log_format)
console_handler.setFormatter(formatter)

# Add handler to the logger
# logger.addHandler(console_handler)


def register_workout(
    *,
    appsync_url,
    workout,

):

    data = json.dumps(
        {
            "operationName": "updateRowingResult",
            "query": """mutation updateRowingResult($result: RowingResultInput!) {
                rowingResult(result: $result) {
                    id
                    workoutId
                    playerId
                    distance
                    time
                    strokeRate
                    power
                    pace
                    calories
                    formScore
                    timestamp
                }
            }""",
            "variables": {
                "result": {
                   "workoutId": workout['workout_id'],
                   "playerId": workout['player_id'], 
                   "distance": workout['distance_goal'],
                    "time": workout['time'],
                    "strokeRate": workout['stroke_rate'],
                    "power": workout['power'],
                    "pace": workout['pace'],
                    "calories": workout['calories'],
                    "formScore": workout['score'],
                    "timestamp": workout['timestamp']
                }
            },
        }
    ).encode()
    # we use distance goal in this case as distance always goes to zero and we need it for the leaderboard.

    logger.debug("Payload for AppSync: %s", data)
    headers = aws_sign_v4.get_awsv4_appsync_headers(appsync_url, data)
    try:
        with urlopen(
            Request(
                appsync_url,
                data=data,
                headers=headers,
                method="POST",
            ),
            timeout=5,
        ) as r:
            body = r.read().decode("utf-8")
            logger.debug("Appsync status code: %s", r.status)
            logger.debug("Response Body: %s", body)
            if r.status != 200:
                raise Exception("GraphQL call failed")
            parsed = json.loads(body)
            if "errors" in parsed:
                # if logger.level > logging.DEBUG:  # Log if not already logged above
                logger.error("Appsync status code: %s", r.status)
                logger.error("Response Body: %s", body)
                raise Exception("GraphQL call failed")

    except HTTPError as e:
        logger.error("Appsync status code: %s", e.status)
        logger.error("Response Body: %s", e.read().decode("utf-8"))

        raise e
