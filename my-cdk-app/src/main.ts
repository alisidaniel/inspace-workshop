import { App, CfnOutput, Duration, RemovalPolicy, Stack, StackProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as lambdaNodejs from 'aws-cdk-lib/aws-lambda-nodejs';
import * as path from 'path';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';

export class MyStack extends Stack {
  constructor(scope: Construct, id: string, props: StackProps = {}) {
    super(scope, id, props);

    // define resources here...

      
    // ── Step 3: S3 Bucket ──────────────────────────
    const bucket = new s3.Bucket(this, 'FilesBucket', {
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    new CfnOutput(this, 'BucketName', {
      value: bucket.bucketName,
      description: 'The S3 bucket name',
    });

      // ── Step 4: Lambda Function ────────────────────  <-- ADD BELOW HERE
      const fn = new lambdaNodejs.NodejsFunction(this, 'FileHandler', {
      entry: path.join(__dirname, '../src/lambda/handler.ts'),
      handler: 'handler',
      runtime: lambda.Runtime.NODEJS_22_X,
      timeout: Duration.seconds(30),
      memorySize: 256,
      environment: {
        BUCKET_NAME: bucket.bucketName,
      },
    });

    bucket.grantReadWrite(fn);


    // gateway
    const api = new apigateway.RestApi(this, 'FilesApi', {
      restApiName: 'file-storage-api',
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
      },
    });
    
    const integration = new apigateway.LambdaIntegration(fn, {
      proxy: true,
    });
    
    const files = api.root.addResource('files');
    files.addMethod('GET', integration);

    new CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'REST API base URL',
    });



  }
}

// for development, use account/region from cdk cli
const devEnv = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: process.env.CDK_DEFAULT_REGION,
};

const app = new App();

new MyStack(app, 'my-cdk-app-dev', { env: devEnv });
// new MyStack(app, 'my-cdk-app-prod', { env: prodEnv });

app.synth();