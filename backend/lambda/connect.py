import json
import logging
import os
import boto3
from datetime import datetime

# Set up logging
logger = logging.getLogger()
logger.setLevel(logging.INFO)

# Initialize DynamoDB resource
dynamodb = boto3.resource("dynamodb")


def handler(event, context):
    """
    Handle WebSocket $connect route

    Args:
        event: API Gateway event
        context: Lambda context

    Returns:
        API Gateway response
    """
    try:
        connection_id = event["requestContext"]["connectionId"]
        logger.info(f"Client connected with ID: {connection_id}")

        # You can store connection IDs in DynamoDB for broadcasting or tracking active connections
        table = dynamodb.Table(os.environ.get("TABLE_NAME"))
        table.put_item(
            Item={
                "id": connection_id,
                "connection_id": connection_id,
                "connected_at": datetime.utcnow().isoformat(),
                "status": "connected",
            }
        )

        return {
            "statusCode": 200,
            "body": json.dumps({"message": "Connected successfully"}),
        }
    except Exception as e:
        logger.error(f"Error in $connect handler: {str(e)}")
        return {"statusCode": 500, "body": json.dumps({"message": f"Error: {str(e)}"})}
