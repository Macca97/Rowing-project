import json
import logging
import os
import boto3
import uuid
from datetime import datetime
from botocore.exceptions import ClientError

# Set up logging
logger = logging.getLogger()
logger.setLevel(logging.INFO)

# Initialize DynamoDB resource
dynamodb = boto3.resource("dynamodb")


def get_connection_url(domain_name, stage):
    """Build WebSocket connection URL"""
    return f"https://{domain_name}/{stage}"


def send_to_connection(connection_id, domain_name, stage, data):
    """Send message to a WebSocket connection"""
    gateway_api = boto3.client(
        "apigatewaymanagementapi", endpoint_url=get_connection_url(domain_name, stage)
    )
    try:
        gateway_api.post_to_connection(
            ConnectionId=connection_id, Data=json.dumps(data).encode("utf-8")
        )
    except ClientError as e:
        if e.response["Error"]["Code"] == "GoneException":
            # Connection is no longer valid
            logger.info(f"Connection {connection_id} is gone, removing from database")
            table = dynamodb.Table(os.environ.get("TABLE_NAME"))
            table.delete_item(Key={"id": connection_id})
        else:
            logger.error(
                f"Error sending message to connection {connection_id}: {str(e)}"
            )
            raise


def broadcast_message(domain_name, stage, data):
    """Broadcast message to all connected clients"""
    table = dynamodb.Table(os.environ.get("TABLE_NAME"))

    # Scan for all active connections
    response = table.scan(
        FilterExpression="attribute_exists(id) AND attribute_not_exists(deleted)"
    )

    connections = response["Items"]

    logger.info(connections)
    # Send message to each connection
    for connection in connections:
        try:
            send_to_connection(connection["id"], domain_name, stage, data)
        except Exception as e:
            logger.error(f"Error broadcasting to {connection['id']}: {str(e)}")


def handler(event, context):
    """
    Handle WebSocket message route for rowing data

    Args:
        event: API Gateway event
        context: Lambda context

    Returns:
        API Gateway response
    """
    try:
        connection_id = event["requestContext"]["connectionId"]
        domain_name = event["requestContext"]["domainName"]
        stage = event["requestContext"]["stage"]

        logger.info(f"Received message from ID: {connection_id}")

        # Parse the body data

        body = json.loads(event.get("body", "{}"))

        if not body or "message" not in body:
            logger.warning("Invalid message format, missing message field")
            return {
                "statusCode": 400,
                "body": json.dumps({"error": "Invalid message format"}),
            }

        # Extract rowing data
        rowing_data = body["message"]
        logger.info(f"Rowing data: {rowing_data}")
        # Add metadata
        # rowing_data["id"] = str(uuid.uuid4())
        rowing_data["timestamp"] = datetime.utcnow().isoformat()
        rowing_data["id"] = connection_id

        # Save to DynamoDB
        # table = dynamodb.Table(os.environ.get("TABLE_NAME"))
        # response = table.put_item(Item=rowing_data)

        # logger.info(f"Saved rowing data to DynamoDB: {response}")

        # Prepare response data
        response_data = {"type": "rowing_update", "data": rowing_data}
        response_data = rowing_data

        # Broadcast the update to all connected clients
        broadcast_message(domain_name, stage, response_data)

        return {
            "statusCode": 200,
            "body": json.dumps({"message": "Data saved and broadcast successfully"}),
        }
    except Exception as e:
        logger.error(f"Error processing message: {str(e)}")
        return {
            "statusCode": 500,
            "body": json.dumps({"error": f"Server error: {str(e)}"}),
        }
