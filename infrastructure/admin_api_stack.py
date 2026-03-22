from aws_cdk import (
    Stack,
    aws_lambda as lambda_,
    aws_apigateway as apigateway,
    aws_iam as iam,
    CfnOutput,
    Duration
)
from constructs import Construct

class AdminApiStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # Create IAM role for Lambda with IoT permissions
        admin_lambda_role = iam.Role(
            self, "AdminLambdaRole",
            assumed_by=iam.ServicePrincipal("lambda.amazonaws.com"),
            managed_policies=[
                iam.ManagedPolicy.from_aws_managed_policy_name("service-role/AWSLambdaBasicExecutionRole"),
            ]
        )

        # Add inline policy for IoT access
        admin_lambda_role.add_to_policy(
            iam.PolicyStatement(
                actions=[
                    "iot:Connect",
                    "iot:Publish",
                    "iot:Subscribe",
                    "iot:Receive"
                ],
                resources=["*"]
            )
        )

        # Create Lambda function for Admin API
        admin_lambda = lambda_.Function(
            self, "AdminApiFunction",
            runtime=lambda_.Runtime.PYTHON_3_10,
            code=lambda_.Code.from_asset("lambda/admin_api"),
            handler="index.handler",
            role=admin_lambda_role,
            environment={
                "IOT_ENDPOINT": "",  # Set your IoT endpoint
                "CERT_DIR": "/var/task/certs"
            },
            timeout=Duration.seconds(30),
            memory_size=256
        )

        # Create REST API Gateway
        rest_api = apigateway.RestApi(
            self, "AdminApi",
            rest_api_name="Rowing Admin API",
            description="API for administering rowing workouts",
            default_cors_preflight_options=apigateway.CorsOptions(
                allow_origins=apigateway.Cors.ALL_ORIGINS,
                allow_methods=apigateway.Cors.ALL_METHODS,
                allow_headers=["Content-Type", "Authorization"]
            )
        )

        # Define specific routes instead of using a proxy
        
        # Root endpoint for health check
        root_resource = rest_api.root
        root_integration = apigateway.LambdaIntegration(
            admin_lambda,
            request_templates={"application/json": '{"path": "/", "httpMethod": "$context.httpMethod"}'}
        )
        root_resource.add_method("GET", root_integration)
        
        # Admin resource
        admin_resource = rest_api.root.add_resource("admin")
        
        # Start workout endpoint
        start_workout_resource = admin_resource.add_resource("start-workout")
        start_workout_integration = apigateway.LambdaIntegration(
            admin_lambda,
            request_templates={"application/json": '{"path": "/admin/start-workout", "httpMethod": "$context.httpMethod", "body": $input.json("$")}'}
        )
        start_workout_resource.add_method("POST", start_workout_integration)

        # Output the REST API URL
        CfnOutput(
            self, "AdminApiUrl",
            value=rest_api.url,
            description="URL for the Admin API"
        )
        
        # Output specific endpoint URLs
        CfnOutput(
            self, "StartWorkoutEndpoint",
            value=f"{rest_api.url}admin/start-workout",
            description="URL for starting a workout"
        )