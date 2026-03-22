import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as s3 from 'aws-cdk-lib/aws-s3';


export class EdgeStack extends cdk.Stack {


  constructor(scope: Construct, id: string, props: cdk.StackProps) {
    super(scope, id, props);

    

    const websiteBucket = new s3.Bucket(this, 'websiteBucket', {  
      // bucketName: `row.sports.events.aws.dev`,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    })
    
    const originAccessIdentity = new cloudfront.OriginAccessIdentity(this, 'oai');
    
    

    const cf = new cloudfront.Distribution(this, 'cloudfront', {
      enableLogging: true,
    //   domainNames: [`${service}.${zone.zoneName}`],
    //   certificate: cert,
      defaultRootObject: 'index.html',
      defaultBehavior: {
        origin: new origins.S3Origin(websiteBucket, { originAccessIdentity }),
        compress: true,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,  
        },
    
    })

    websiteBucket.grantRead(originAccessIdentity);


    new cdk.CfnOutput(this, 'websiteS3Bucket', { value: websiteBucket.bucketName, });    
    new cdk.CfnOutput(this, 'cfdomain', { value: cf.domainName });    

  }
}
