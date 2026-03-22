import asyncio
import websockets
import json
import boto3
import os
import uuid
from datetime import datetime

# This script connects to the local WebSocket server and forwards data to DynamoDB
# Use this as an alternative to setting up API Gateway if you just want direct WebSocket-to-DynamoDB

# Initialize DynamoDB client
dynamodb = boto3.resource('dynamodb')
table = dynamodb.Table(os.environ.get('DYNAMODB_TABLE', 'RowingData'))

async def save_to_dynamo(data):
    """Save data to DynamoDB"""
    try:
        # Add metadata
        item = data.copy()
        item['id'] = str(uuid.uuid4())
        item['timestamp'] = datetime.utcnow().isoformat()
        
        # Store power_curve as string to avoid list limitations
        if 'power_curve' in item:
            item['power_curve'] = json.dumps(item['power_curve'])
        
        # Store forcecurve as string to avoid list limitations
        if 'forcecurve' in item:
            item['forcecurve'] = json.dumps(item['forcecurve'])
        
        # Save to DynamoDB
        response = table.put_item(Item=item)
        print(f"Data saved to DynamoDB: {item['id']}")
        return response
    except Exception as e:
        print(f"Error saving to DynamoDB: {e}")
        return None

async def connect_and_stream():
    """Connect to local WebSocket server and stream data to DynamoDB"""
    uri = "ws://localhost:8765"
    async with websockets.connect(uri) as websocket:
        print(f"Connected to {uri}")
        
        # Send start command
        await websocket.send(json.dumps({"command": "start"}))
        
        # Process incoming data
        try:
            while True:
                data = await websocket.recv()
                data_dict = json.loads(data)
                await save_to_dynamo(data_dict)
        except websockets.exceptions.ConnectionClosed:
            print("Connection closed")

if __name__ == "__main__":
    asyncio.run(connect_and_stream())