#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { EdgeStack } from '../lib/edge-stack';

const app = new cdk.App();


const edgeStack = new EdgeStack(app, "RowingEdgeStack", {
});

app.synth();