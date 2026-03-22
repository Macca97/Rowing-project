import * as cdk from "aws-cdk-lib";
import { IotApiStack } from "../lib/iot-api-stack"

const app = new cdk.App();

new IotApiStack(app, "iotapi", {})