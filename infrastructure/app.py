#!/usr/bin/env python3
import os
import aws_cdk as cdk
from constructs import Construct
from aws_cdk import (
    Stack,
    aws_dynamodb as dynamodb,
    aws_apigatewayv2 as apigatewayv2,
    aws_lambda as lambda_,
    aws_iam as iam,
    CfnOutput,
    RemovalPolicy,
)

class RowingDataWebSocketStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # DynamoDB Table
        table = dynamodb.Table(
            self, "RowingDataTable",
            table_name="RowingData",
            billing_mode=dynamodb.BillingMode.PAY_PER_REQUEST,
            partition_key=dynamodb.Attribute(
                name="id",
                type=dynamodb.AttributeType.STRING
            ),
        )
        
        # Add Global Secondary Index for timestamp-based queries
        table.add_global_secondary_index(
            index_name="TimestampIndex",
            partition_key=dynamodb.Attribute(
                name="timestamp",
                type=dynamodb.AttributeType.STRING
            ),
            projection_type=dynamodb.ProjectionType.ALL
        )

        # Define Lambda Functions
        connect_function = lambda_.Function(
            self, "ConnectFunction",
            runtime=lambda_.Runtime.PYTHON_3_9,
            code=lambda_.Code.from_asset("../backend/lambda"),
            handler="connect.handler",
            environment={
                "TABLE_NAME": table.table_name
            }
        )
        
        disconnect_function = lambda_.Function(
            self, "DisconnectFunction",
            runtime=lambda_.Runtime.PYTHON_3_9,
            code=lambda_.Code.from_asset("../backend/lambda"),
            handler="disconnect.handler",
            environment={
                "TABLE_NAME": table.table_name
            }
        )
        
        message_function = lambda_.Function(
            self, "MessageFunction",
            runtime=lambda_.Runtime.PYTHON_3_9,
            code=lambda_.Code.from_asset("../backend/lambda"),
            handler="message.handler",
            environment={
                "TABLE_NAME": table.table_name
            }
        )
        
        # Grant DynamoDB permissions to the Lambda functions
        table.grant_read_write_data(connect_function)
        table.grant_read_write_data(disconnect_function)
        table.grant_read_write_data(message_function)

        # API Gateway WebSocket API
        websocket_api = apigatewayv2.CfnApi(
            self, "WebSocketAPI",
            name="RowingDataWebSocketAPI",
            protocol_type="WEBSOCKET",
            route_selection_expression="$request.body.action"
        )
        
        # Connect Integration
        connect_integration = apigatewayv2.CfnIntegration(
            self, "ConnectIntegration",
            api_id=websocket_api.ref,
            integration_type="AWS_PROXY",
            integration_uri=f"arn:aws:apigateway:{cdk.Aws.REGION}:lambda:path/2015-03-31/functions/{connect_function.function_arn}/invocations"
        )
        
        # Connect Route
        connect_route = apigatewayv2.CfnRoute(
            self, "ConnectRoute",
            api_id=websocket_api.ref,
            route_key="$connect",
            authorization_type="NONE",
            target=f"integrations/{connect_integration.ref}"
        )
        
        # Disconnect Integration
        disconnect_integration = apigatewayv2.CfnIntegration(
            self, "DisconnectIntegration",
            api_id=websocket_api.ref,
            integration_type="AWS_PROXY",
            integration_uri=f"arn:aws:apigateway:{cdk.Aws.REGION}:lambda:path/2015-03-31/functions/{disconnect_function.function_arn}/invocations"
        )
        
        # Disconnect Route
        disconnect_route = apigatewayv2.CfnRoute(
            self, "DisconnectRoute",
            api_id=websocket_api.ref,
            route_key="$disconnect",
            authorization_type="NONE",
            target=f"integrations/{disconnect_integration.ref}"
        )
        
        # Message Integration
        message_integration = apigatewayv2.CfnIntegration(
            self, "MessageIntegration",
            api_id=websocket_api.ref,
            integration_type="AWS_PROXY",
            integration_uri=f"arn:aws:apigateway:{cdk.Aws.REGION}:lambda:path/2015-03-31/functions/{message_function.function_arn}/invocations"
        )
        
        # Message Route
        message_route = apigatewayv2.CfnRoute(
            self, "MessageRoute",
            api_id=websocket_api.ref,
            route_key="sendData",
            authorization_type="NONE",
            target=f"integrations/{message_integration.ref}"
        )
        
        # Deployment and Stage
        deployment = apigatewayv2.CfnDeployment(
            self, "Deployment",
            api_id=websocket_api.ref
        )
        
        # Add dependency to ensure routes are created before the deployment
        deployment.add_depends_on(connect_route)
        deployment.add_depends_on(disconnect_route)
        deployment.add_depends_on(message_route)
        
        stage = apigatewayv2.CfnStage(
            self, "ProdStage",
            api_id=websocket_api.ref,
            deployment_id=deployment.ref,
            stage_name="prod"
        )
        
        # Grant permissions to invoke Lambda functions from API Gateway
        connect_function.add_permission(
            "ConnectPermission",
            principal=iam.ServicePrincipal("apigateway.amazonaws.com"),
            source_arn=f"arn:aws:execute-api:{cdk.Aws.REGION}:{cdk.Aws.ACCOUNT_ID}:{websocket_api.ref}/*/$connect"
        )
        
        disconnect_function.add_permission(
            "DisconnectPermission",
            principal=iam.ServicePrincipal("apigateway.amazonaws.com"),
            source_arn=f"arn:aws:execute-api:{cdk.Aws.REGION}:{cdk.Aws.ACCOUNT_ID}:{websocket_api.ref}/*/$disconnect"
        )
        
        message_function.add_permission(
            "MessagePermission",
            principal=iam.ServicePrincipal("apigateway.amazonaws.com"),
            source_arn=f"arn:aws:execute-api:{cdk.Aws.REGION}:{cdk.Aws.ACCOUNT_ID}:{websocket_api.ref}/*/sendData"
        )
        
        # Output the WebSocket URL
        CfnOutput(
            self, "WebSocketURL",
            value=f"wss://{websocket_api.ref}.execute-api.{cdk.Aws.REGION}.amazonaws.com/{stage.stage_name}",
            description="WebSocket URL for the API Gateway"
        )
        
        # Output the DynamoDB table name
        CfnOutput(
            self, "DynamoDBTableName",
            value=table.table_name,
            description="Name of the DynamoDB table"
        )

app = cdk.App()
RowingDataWebSocketStack(app, "RowingDataWebSocketStack")

# # Import and deploy the Bedrock Coach stack
# from bedrock_stack import BedrockCoachStack
# BedrockCoachStack(app, "BedrockCoachStack")

app.synth()