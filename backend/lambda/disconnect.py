import json
import logging
import os
import boto3

# Set up logging
logger = logging.getLogger()
logger.setLevel(logging.INFO)

# Initialize DynamoDB resource
dynamodb = boto3.resource("dynamodb")


def handler(event, context):
    """
    Handle WebSocket $disconnect route

    Args:
        event: API Gateway event
        context: Lambda context

    Returns:
        API Gateway response
    """
    try:
        connection_id = event["requestContext"]["connectionId"]
        logger.info(f"Client disconnected with ID: {connection_id}")

        # Clean up connection ID from DynamoDB if you're tracking connections
        table = dynamodb.Table(os.environ.get("TABLE_NAME"))
        table.delete_item(Key={"id": connection_id})

        return {
            "statusCode": 200,
            "body": json.dumps({"message": "Disconnected successfully"}),
        }
    except Exception as e:
        logger.error(f"Error in $disconnect handler: {str(e)}")
        return {"statusCode": 500, "body": json.dumps({"message": f"Error: {str(e)}"})}
