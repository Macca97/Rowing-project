import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as iam from 'aws-cdk-lib/aws-iam';

export class IotApiStack extends cdk.Stack {
    constructor(scope: Construct, id: string, props?: cdk.StackProps) {
        super(scope, id, props);

        // Create Lambda function
        const iotPublishFunction = new lambda.Function(this, 'IotPublishFunction', {
            runtime: lambda.Runtime.NODEJS_18_X,
            handler: 'index.handler',
            code: lambda.Code.fromAsset('../admin_api/lambda'),
            environment: {
                IOT_TOPIC: 'erg/actions',
                IOT_ENDPOINT: process.env.IOT_ENDPOINT || ''
            }
        });

        // Grant Lambda permission to publish to IoT
        iotPublishFunction.addToRolePolicy(new iam.PolicyStatement({
            actions: [
                'iot:Publish',
                'iot:Connect',
                'iot:DescribeEndpoint'
            ],
            resources: ['*']
        }));

        // Create API Gateway
        const api = new apigateway.RestApi(this, 'IotMessagesApi', {
            restApiName: 'IoT Messages Service',
            description: 'API for sending messages to IoT topics'
        });

        // Add resource and method
        const messages = api.root.addResource('messages');
        messages.addMethod('POST', new apigateway.LambdaIntegration(iotPublishFunction));
    }
}