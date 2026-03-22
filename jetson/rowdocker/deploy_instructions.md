# Deploying the WebSocket API Gateway to DynamoDB Solution

This document provides detailed instructions for deploying the WebSocket API Gateway to DynamoDB solution for real-time rowing data streaming using AWS CDK.

## Prerequisites

1. AWS Account with appropriate permissions
2. AWS CLI installed and configured
3. Node.js and npm installed (required for AWS CDK)
4. Python 3.9 or later
5. AWS CDK Toolkit installed: `npm install -g aws-cdk`

## Deployment Steps

### 1. Install Dependencies

```bash
# Install Python dependencies for the application
pip install -r requirements.txt

# Install dependencies for the CDK infrastructure
cd infrastructure
pip install -r requirements.txt
```

### 2. Deploy AWS Infrastructure using CDK

The `infrastructure/app.py` file contains the CDK stack that sets up:
- DynamoDB table for rowing data
- API Gateway WebSocket API
- Lambda functions for WebSocket event handling

```bash
# Navigate to infrastructure directory if not already there
cd infrastructure

# Bootstrap CDK (only needed once per account/region)
cdk bootstrap

# Deploy the CDK stack
cdk deploy

# Follow the prompts to approve the deployment
```

After deployment completes, note the outputs:
- WebSocketURL
- DynamoDBTableName

### 2. Set Up Environment

```bash
# Install required packages
pip install -r requirements.txt

# Set the API Gateway WebSocket endpoint environment variable
export WEBSOCKET_API_ENDPOINT=<your-websocket-url-from-cdk-output>

# Set the DynamoDB table name
export DYNAMODB_TABLE=<your-dynamodb-table-name>
```

### 3. Run the Application

You have two options for connecting to DynamoDB:

#### Option 1: Direct DynamoDB Integration from Server

```bash
# Run the server with direct DynamoDB integration
python backend/server.py
```

This will:
1. Start a WebSocket server on localhost:8765
2. Generate simulated rowing data
3. Store the data directly in DynamoDB
4. Stream data to connected WebSocket clients

#### Option 2: Via API Gateway WebSocket

```bash
# First, run the local WebSocket server
python backend/server.py

# In another terminal, run a client that connects to the WebSocket API Gateway
python backend/websocket_to_dynamo.py
```

### 4. Testing the Solution

#### Test Local WebSocket Server

```javascript
// In a browser console
const ws = new WebSocket('ws://localhost:8765');
ws.onmessage = (event) => console.log(JSON.parse(event.data));
```

#### Test API Gateway WebSocket

```javascript
// Replace with your API Gateway WebSocket URL from CloudFormation outputs
const ws = new WebSocket('wss://<your-api-id>.execute-api.<region>.amazonaws.com/prod');

// Send a message with the action 'sendData'
ws.onopen = () => {
  ws.send(JSON.stringify({
    action: 'sendData',
    data: {
      stroke_rate: 30,
      power: 250,
      pace: 120,
      distance: 1000,
      time: 240,
      calories: 150
    }
  }));
};

ws.onmessage = (event) => console.log(JSON.parse(event.data));
```

#### Verify DynamoDB Data

```bash
# List the most recent items
aws dynamodb scan --table-name RowingData --limit 5

# Query items by timestamp (using the Global Secondary Index)
aws dynamodb query \
  --table-name RowingData \
  --index-name TimestampIndex \
  --key-condition-expression "timestamp > :timestamp" \
  --expression-attribute-values '{":timestamp": {"S": "2023-01-01T00:00:00"}}'
```

## Troubleshooting

### Common Issues

1. **Connection Issues with API Gateway**
   - Check your AWS credentials
   - Verify the WebSocket endpoint URL 
   - Check CloudWatch Logs for Lambda function errors

2. **DynamoDB Permission Errors**
   - Verify IAM role permissions for Lambda functions
   - Ensure the DynamoDB table exists in the correct region

3. **Data Format Issues**
   - Check that power_curve is properly converted to a string
   - Verify all required attributes are present in the data

### CloudWatch Logs

To view Lambda function logs:

```bash
# Get the log group name for the Lambda function
aws logs describe-log-groups --query "logGroups[?contains(logGroupName, 'MessageFunction')].logGroupName"

# Get the log stream
aws logs describe-log-streams --log-group-name <log-group-name> --query "logStreams[*].logStreamName"

# View the logs
aws logs get-log-events --log-group-name <log-group-name> --log-stream-name <log-stream-name>
```

## Clean Up

To delete all created resources:

```bash
# Navigate to infrastructure directory
cd infrastructure

# Delete the CDK stack
cdk destroy

# Confirm deletion when prompted
```