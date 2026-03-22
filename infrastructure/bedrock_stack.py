from aws_cdk import (
    Stack,
    aws_lambda as lambda_,
    aws_apigateway as apigateway,
    aws_iam as iam,
    CfnOutput,
    Duration
)
from constructs import Construct

class BedrockCoachStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # Create IAM role for Lambda with Bedrock permissions
        # bedrock_lambda_role = iam.Role(
        #     self, "BedrockLambdaRole",
        #     assumed_by=iam.ServicePrincipal("lambda.amazonaws.com"),
        #     managed_policies=[
        #         iam.ManagedPolicy.from_aws_managed_policy_name("service-role/AWSLambdaBasicExecutionRole"),
        #     ]
        # )

        # # Add inline policy for Bedrock access
        # bedrock_lambda_role.add_to_policy(
        #     iam.PolicyStatement(
        #         actions=[
        #             "bedrock:InvokeModel",
        #             "bedrock:Converse"
        #         ],
        #         resources=["*"]
        #     )
        # )

        # # Create Lambda function for Bedrock text generation
        # bedrock_lambda = lambda_.Function(
        #     self, "BedrockTextFunction",
        #     runtime=lambda_.Runtime.PYTHON_3_9,
        #     code=lambda_.Code.from_asset("backend/lambda"),
        #     handler="bedrock_text.handler",
        #     role=bedrock_lambda_role,
        #     environment={
        #         "BEDROCK_MODEL_ID": "anthropic.claude-3-sonnet-20240229-v1:0"
        #     },
        #     timeout=Duration.seconds(30),  # Increase timeout for Bedrock calls
        #     memory_size=256
        # )

        # # Create REST API Gateway
        # rest_api = apigateway.RestApi(
        #     self, "BedrockTextApi",
        #     rest_api_name="Bedrock Text API",
        #     description="API for generating rowing coaching text using AWS Bedrock",
        #     default_cors_preflight_options=apigateway.CorsOptions(
        #         allow_origins=apigateway.Cors.ALL_ORIGINS,
        #         allow_methods=apigateway.Cors.ALL_METHODS,
        #         allow_headers=["Content-Type", "Authorization"]
        #     )
        # )

        # # Add a resource and method to the API
        # bedrock_resource = rest_api.root.add_resource("bedrock-text")
        # bedrock_integration = apigateway.LambdaIntegration(bedrock_lambda)
        # bedrock_resource.add_method("POST", bedrock_integration)

        # # Output the REST API URL
        # CfnOutput(
        #     self, "BedrockApiUrl",
        #     value=f"{rest_api.url}bedrock-text",
        #     description="URL for the Bedrock Text API"
        # )