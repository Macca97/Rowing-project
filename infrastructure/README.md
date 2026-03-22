# Rowing Data WebSocket API CDK Project

This project uses AWS CDK to deploy a WebSocket API for streaming rowing data to DynamoDB.

## Infrastructure Components

* **WebSocket API Gateway** - Provides the WebSocket endpoints
* **Lambda Functions** - Handle WebSocket events and write to DynamoDB
* **DynamoDB Table** - Stores rowing data with timestamp-based queries

## Deployment

1. Install dependencies:
   ```
   pip install -r requirements.txt
   ```

2. Bootstrap CDK in your AWS account (if not already done):
   ```
   cdk bootstrap
   ```

3. Deploy the stack:
   ```
   cdk deploy
   ```

4. After deployment, note the WebSocket URL from the outputs. This URL will be used in the main application.

## Useful CDK Commands

* `cdk ls`          list all stacks in the app
* `cdk synth`       emits the synthesized CloudFormation template
* `cdk deploy`      deploy this stack to your default AWS account/region
* `cdk diff`        compare deployed stack with current state
* `cdk docs`        open CDK documentation