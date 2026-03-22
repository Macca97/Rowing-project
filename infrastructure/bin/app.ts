#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { EdgeStack } from '../lib/edge-stack';


const app = new cdk.App();

// Deploy the Frontend stack
const frontendStack = new EdgeStack(app, 'RowingDataFrontendStack', {
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: process.env.CDK_DEFAULT_REGION },
});

// Add tags to all resources
app.synth();