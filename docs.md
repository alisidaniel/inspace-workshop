# AWS CDK Workshop
## Step-by-Step Teaching Guide

> **Stack:** Projen · AWS CDK v2 · Lambda · S3
>
> | Duration | Level | Prerequisites | Outcome |
> |----------|-------|---------------|---------|
> | 1-2 hours | Beginner–Intermediate | Node.js + AWS CLI | Deployed Lambda + S3 API |

---

## What We Are Building

A file storage API with three endpoints:

- `GET /files` — list all uploaded files
- `POST /files/upload` — get a secure upload URL
- `GET /files/download` — get a secure download link

```
Client  →  API Gateway  →  Lambda  →  S3 Bucket
```

---

## Module 0: Prerequisites & Setup

Before writing any code, every student needs a working local environment and an AWS account. Run through this checklist together at the start of the session.

### Step 0.1 — Check Node.js

```bash
node --version    # must be v18 or newer
npm --version
```

> ⚠️ **If Node.js is missing or older than v18**, go to [nodejs.org](https://nodejs.org) and install the LTS version before continuing.

---

### Step 0.2 — Install the AWS CLI

```bash
# macOS (Homebrew)
brew install awscli

# Windows (winget)
winget install Amazon.AWSCLI

# Verify installation
aws --version
```

---

### Step 0.3 — Configure AWS Credentials

Each student needs AWS credentials with permissions to create Lambda, S3, API Gateway, and IAM resources. Use a sandbox account for workshops.

```bash
aws configure
```

The CLI will prompt for four values:

1. **AWS Access Key ID** — from the IAM console or your instructor
2. **AWS Secret Access Key** — keep this private, never commit it
3. **Default region** — use `eu-west-1` or your nearest region
4. **Default output format** — type `json`

```bash
export AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
export AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
export AWS_DEFAULT_REGION=eu-west-1
```

Test that credentials work:

```bash
aws sts get-caller-identity
```

> ✅ **Checkpoint:** You should see your AWS account ID, user ARN, and user ID printed in the terminal. If you see an error, double-check the access key values.

---

### Step 0.4 — Install the CDK CLI

```bash
npm install -g aws-cdk

cdk --version    # should print 2.x.x
```

---

### Instructor Notes — Module 0

> ℹ️ Allow 20 minutes for setup. Most problems at this stage are credential-related. Common issues:
> - **Wrong region** — students pick a region far from their location, increasing latency and confusing console views.
> - **Permission errors** — the IAM user needs `AdministratorAccess` or a scoped policy covering CDK resources.
> - **Windows path issues** — recommend WSL2 for Windows users if possible.

---

## Module 1: What is Projen?

Start with a question to the class: *"How many config files does a typical Node.js project have?"*

Let students guess, then reveal the answer: `package.json`, `tsconfig.json`, `.eslintrc`, `.prettierrc`, `jest.config.js`, `.gitignore`, `.npmrc` — easily 7 or more. Projen manages all of them from a single TypeScript file.

### The Core Idea

| Without Projen | With Projen |
|----------------|-------------|
| Edit `package.json` by hand | Edit `.projenrc.ts` — Projen generates `package.json` |
| Manually sync tsconfig and eslint | Projen keeps all configs consistent |
| Different configs per project | One pattern, enforced everywhere |
| Config drift over time | Run `npx projen` to regenerate everything |

---

### Step 1.1 — Create a New Project

```bash
mkdir my-cdk-app
cd my-cdk-app

npm install -g yarn # projen defaults to yarn 

Optional

# Install nvm if you don't have it
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash

#install the latest Node 22
nvm install 22
nvm use 22

# Verify
node --version   # should show v22.13.0 or higher



npx projen new awscdk-app-ts --no-git
```

Watch what happens. Projen will:

- Create `.projenrc.ts` — the single source of truth
- Generate `package.json`, `tsconfig.json`, `jest.config.js`, `.eslintrc`, and more
- Install all dependencies
- Create a starter CDK app in `src/`

---

### Step 1.2 — Explore the Generated Files

```bash
code .
```

Point out:

- **Do not edit** — you will see this comment at the top of `package.json` and other generated files
- `.projenrc.ts` is the **only** file you edit to change project config
- `src/main.ts` is the CDK entry point — this one you **do** edit

---

### Step 1.3 — Make a Change via Projen

Open `.projenrc.ts` and add a description:

```typescript
const project = new awscdk.AwsCdkTypeScriptApp({
  cdkVersion: '2.189.1',
  name: 'my-cdk-app',
  description: 'My first CDK project',  // <-- add this
  projenrcTs: true,
});
project.synth();
```

Now run Projen to regenerate:

```bash
npx projen
```

Open `package.json`. The description field is now there — generated from your single source of truth.

> 💡 **Teaching moment:** Ask students: why is this valuable in a team? (Consistent configs, no drift, code-reviewed changes to tooling, onboarding is just one command.)

---

## Module 2: CDK Concepts

Before writing any infrastructure, students need to understand CDK's three-tier hierarchy. This is the mental model everything else builds on.

### The Hierarchy: App → Stack → Construct

| Level | What it is | Maps to |
|-------|-----------|---------|
| App | The CDK program entry point | One `cdk deploy` command |
| Stack | A deployable unit | One CloudFormation stack |
| Construct | A reusable component | One or more AWS resources |

Draw this on the whiteboard:

```
App
  └── Stack (FileStorageDev)
        ├── Construct: S3 Bucket
        ├── Construct: Lambda Function
        └── Construct: API Gateway
```

---

### The Three Construct Levels

| Level | Example | What it does |
|-------|---------|-------------|
| L1 (Cfn*) | `CfnBucket` | Exact 1:1 mapping to CloudFormation — verbose, full control |
| L2 (Resource) | `s3.Bucket` | Higher-level with sane defaults, helper methods like `grantRead()` |
| L3 (Pattern) | `FileStorageApi` | Your own construct — bundles multiple resources into one reusable unit |

---

### Step 2.1 — Look at the Starter Stack

Open `src/main.ts`. Read it together and explain each part:

```typescript
import { App, Stack, StackProps } from 'aws-cdk-lib';

export class MyStack extends Stack {
  constructor(scope, id, props) {
    super(scope, id, props);  // always call super first
    // define resources here
  }
}

const app = new App();          // top of the hierarchy
new MyStack(app, 'MyStack');    // stack inside the app
app.synth();                    // generate CloudFormation
```

---

### Step 2.2 — What is Synth?

```bash
npx cdk synth
```

Look inside the `cdk.out/` folder. Open the JSON file. Explain:

- CDK TypeScript compiles to JavaScript
- The JavaScript program runs and produces a CloudFormation template (JSON/YAML)
- CloudFormation reads that template and creates the actual AWS resources
- CDK is just a program that generates CloudFormation — you could write CloudFormation directly, but CDK is much more powerful

> 💡 **Teaching moment:** Ask students: what is the difference between `synth` and `deploy`? Synth generates the template locally. Deploy sends it to AWS CloudFormation, which creates/updates the real resources.

---

## Module 3: Building the S3 Bucket

S3 is a great starting point because the concepts are familiar and the CDK L2 construct shows how much configuration CDK handles automatically.

### Step 3.1 — Add the S3 Import

```typescript
import * as s3 from 'aws-cdk-lib/aws-s3';
```

---

### Step 3.2 — Create the Bucket

Inside the stack constructor, add:

```typescript
const bucket = new s3.Bucket(this, 'FilesBucket', {
  encryption: s3.BucketEncryption.S3_MANAGED,
  blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
  removalPolicy: RemovalPolicy.DESTROY,
  autoDeleteObjects: true,
});
```

---

### Step 3.3 — Understand Each Property

Go through each property with the class. Ask students to guess what each one does before revealing:

| Property | What it does | Why we set it |
|----------|-------------|---------------|
| `encryption: S3_MANAGED` | Encrypts all objects with AES-256 | Security best practice — data at rest is protected |
| `blockPublicAccess: BLOCK_ALL` | Prevents any public URL access | Files should only be accessible via Lambda |
| `removalPolicy: DESTROY` | Deletes bucket on `cdk destroy` | Demo/dev only — use `RETAIN` in production! |
| `autoDeleteObjects: true` | Empties bucket before deletion | Required with DESTROY — S3 cannot delete a non-empty bucket |

> ⚠️ **Production warning:** Always use `RemovalPolicy.RETAIN` in production. `DESTROY` will delete all your data when you run `cdk destroy`. This workshop uses `DESTROY` for easy cleanup.

---

### Step 3.4 — Synth and Inspect

```bash
npx cdk synth
```

Open `cdk.out/` and find the `AWS::S3::Bucket` resource. Ask: where did `BlockPublicAcls` come from? CDK translated `blockPublicAccess: BLOCK_ALL` into four separate CloudFormation properties automatically. This is the value of L2 constructs.

---

### Step 3.5 — Output the Bucket Name

```typescript
import { CfnOutput } from 'aws-cdk-lib';

new CfnOutput(this, 'BucketName', {
  value: bucket.bucketName,
  description: 'The S3 bucket name',
});
```

> 💡 CDK resolves `bucket.bucketName` at deploy time — it becomes a CloudFormation reference that resolves to the actual generated name.

---

## Module 4: Building the Lambda Function

### Step 4.1 — Create the Lambda Handler File

Create a new file at `src/lambda/handler.ts`:

```typescript
import { S3Client, ListObjectsV2Command } from '@aws-sdk/client-s3';

// Create client OUTSIDE handler — reused across warm invocations
const s3 = new S3Client({});
const BUCKET = process.env.BUCKET_NAME!;

export async function handler(event: any) {
  const result = await s3.send(
    new ListObjectsV2Command({ Bucket: BUCKET })
  );
  return {
    statusCode: 200,
    body: JSON.stringify(result.Contents ?? []),
  };
}
```

---

### Step 4.2 — Understand the S3 Client Pattern

Point out the comment and explain the Lambda execution model:

| Invocation type | What happens to the container |
|----------------|-------------------------------|
| First invocation (cold start) | Lambda creates a new container, runs all code including the client constructor |
| Subsequent invocations (warm) | Lambda reuses the same container — the client already exists |
| Why this matters | Creating the S3 client inside the handler creates it on every request — wasteful and slower |

---

### Step 4.3 — Add NodejsFunction to the Stack

```typescript
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as lambdaNodejs from 'aws-cdk-lib/aws-lambda-nodejs';
import * as path from 'path';

const fn = new lambdaNodejs.NodejsFunction(this, 'FileHandler', {
  entry: path.join(__dirname, '../lambda/handler.ts'),
  handler: 'handler',
  runtime: lambda.Runtime.NODEJS_22_X,
  timeout: Duration.seconds(30),
  memorySize: 256,
  environment: {
    BUCKET_NAME: bucket.bucketName,  // injected at deploy time
  },
});
```

---

### Step 4.4 — Discuss NodejsFunction

Ask students: what is special about `NodejsFunction` vs the basic `Function` construct?

- `NodejsFunction` uses **esbuild** to bundle TypeScript into a single JavaScript file automatically
- No need to compile manually, run `tsc`, or manage a `node_modules` folder in the zip
- The bundle is much smaller — only the code you actually import gets included
- Faster cold starts because the Lambda has less to load

> 💡 **Teaching moment:** Ask: how does Lambda know the bucket name? `bucket.bucketName` resolves to a CloudFormation reference at deploy time. CDK wires these connections automatically — you never hardcode an ARN or name.

---

## Module 5: Wiring Up API Gateway

### Step 5.1 — Add a REST API

```typescript
import * as apigateway from 'aws-cdk-lib/aws-apigateway';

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
```

---

### Step 5.2 — Explain Lambda Proxy Integration

The `proxy: true` setting is the most important concept here. With proxy integration:

- API Gateway passes the entire HTTP request to Lambda as a JSON event object
- Lambda returns a JSON object with `statusCode`, `headers`, and `body`
- API Gateway translates this back to an HTTP response for the client
- Lambda has full control over the HTTP response — no mapping templates needed

---

### Step 5.3 — Add the API URL Output

```typescript
new CfnOutput(this, 'ApiUrl', {
  value: api.url,
  description: 'REST API base URL',
});
```

---

### Step 5.4 — Synth and Review the Template

```bash
npx cdk synth
```

Find the following resources in `cdk.out/` and discuss:

- `AWS::ApiGateway::RestApi` — the API itself
- `AWS::ApiGateway::Deployment` — a snapshot of the API configuration
- `AWS::ApiGateway::Stage` — a named version (`dev`, `prod`) with access to the deployed API
- `AWS::ApiGateway::Method` — one entry per route (`GET /files` in our case)

---

## Module 6: IAM Permissions

Lambda needs permission to read and write to S3. Without explicit permissions, everything is denied by default.

### The Principle of Least Privilege

Only grant the permissions a service actually needs, nothing more. Ask students: why?

- If Lambda is compromised, an attacker can only do what Lambda is allowed to do
- Accidental bugs in code cannot accidentally delete data if the role lacks `s3:DeleteObject`
- Auditors and compliance frameworks require demonstrable least-privilege access

---

### Step 6.1 — Grant S3 Permissions

CDK L2 constructs provide `grant` helper methods that handle the IAM plumbing automatically:

```typescript
// This one line creates an IAM policy and attaches it to Lambda's role
bucket.grantReadWrite(fn);
```

Ask students: what does `grantReadWrite` actually do? Show them in the synthesized template:

- Creates an IAM Policy with `s3:GetObject`, `s3:PutObject`, `s3:DeleteObject`, `s3:ListBucket`
- Scopes the policy to just this bucket's ARN
- Attaches the policy to the Lambda execution role

---

### Step 6.2 — Compare Approaches

| Approach | Example | Problem |
|----------|---------|---------|
| Wildcard (never do this) | `s3:*` on `Resource: *` | Lambda could access any bucket in the account |
| Service wildcard | `s3:*` on `Resource: bucket-arn/*` | Lambda could delete the entire bucket |
| Least privilege (correct) | `s3:GetObject` + `s3:PutObject` on exact ARN | Lambda can only read and write — nothing else |
| CDK grant methods (best) | `bucket.grantReadWrite(fn)` | CDK picks the right actions automatically |

> ⚠️ **Never use `Resource: "*"` in production.** Always scope permissions to the exact resource ARN. CDK grant methods do this correctly by default.

---

## Module 7: Deploy and Test

### Step 7.1 — Bootstrap (One-Time Setup)

CDK needs a staging bucket in your AWS account to upload Lambda code and assets. This only needs to be done once per account per region:

```bash
npx cdk bootstrap
```

This creates a CloudFormation stack called `CDKToolkit` in your account. You will see it in the AWS Console under CloudFormation.

---

### Step 7.2 — Deploy

```bash
npx cdk deploy
```

CDK will ask for confirmation before creating IAM resources — type `y` and press Enter. Watch the output. You will see:

1. CDK bundles the Lambda with esbuild
2. CDK uploads the bundle to the bootstrap S3 bucket
3. CDK sends the CloudFormation template to AWS
4. CloudFormation creates all resources in the correct order
5. CDK prints the outputs — copy the `ApiUrl`

---

### Step 7.3 — Test the API

```bash
# List files (should return an empty array at first)
curl https://abc123.execute-api.eu-west-1.amazonaws.com/prod/files

# Expected response:
# {"files":[]}
```

Have students open the AWS Console and explore:

- **Lambda console** — find the function, view the code, check the environment variables
- **S3 console** — find the bucket, confirm encryption and block public access settings
- **API Gateway console** — find the API, explore the resources and methods
- **CloudFormation console** — find the stack and view all the resources it manages

---

### Step 7.4 — Read the Lambda Logs

Every Lambda invocation is logged to CloudWatch Logs automatically:

```bash
aws logs tail /aws/lambda/MyStack-FileHandler-XXXX --follow
```

Make another API request and watch the log appear in real time.

> ✅ **Milestone:** Every student should have a working API URL they can call from their terminal. Celebrate this before moving to testing.

---

## Module 8: CDK Unit Testing

One of CDK's most powerful features is the ability to write unit tests against the infrastructure. These tests run locally, run fast, and require no AWS account.

### Step 8.1 — Understand CDK Testing

CDK testing works by synthesizing the CloudFormation template and then asserting properties about it:

```typescript
import { App } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { MyStack } from '../src/main';

test('bucket has encryption', () => {
  const app = new App();
  const stack = new MyStack(app, 'TestStack');
  const template = Template.fromStack(stack);

  template.hasResourceProperties('AWS::S3::Bucket', {
    BucketEncryption: {
      ServerSideEncryptionConfiguration: [
        { ServerSideEncryptionByDefault: { SSEAlgorithm: 'AES256' } }
      ]
    }
  });
});
```

---

### Step 8.2 — Run the Tests

```bash
npm test
```

All tests should pass. Things being tested:

- The S3 bucket has AES-256 encryption enabled
- The bucket blocks all public access
- The Lambda uses Node.js 22 runtime
- The Lambda has `BUCKET_NAME` in its environment variables
- The API Gateway has been created
- The CloudFormation outputs exist (`ApiUrl`, `BucketName`)

---

### Step 8.3 — Write a New Test

Have students write a test that checks Lambda timeout is 30 seconds:

```typescript
test('Lambda timeout is 30 seconds', () => {
  template.hasResourceProperties('AWS::Lambda::Function', {
    Timeout: 30,
  });
});
```

Then break it intentionally — change `Timeout: 30` to `Timeout: 60` and run again. CDK will tell you exactly what the actual value is vs what you expected.

---

### Step 8.4 — Snapshot Testing

Snapshot tests capture the entire template and fail if anything changes unexpectedly:

```typescript
test('matches snapshot', () => {
  expect(template.toJSON()).toMatchSnapshot();
});
```

Run the tests — a snapshot file will be created in `test/__snapshots__/`. Commit this file to git. Now any infrastructure change — even accidental — will break this test and require a deliberate snapshot update.

---

## Module 9: Tear Down & Next Steps

### Step 9.1 — Destroy the Stack

Always clean up at the end of the workshop to avoid AWS charges:

```bash
npx cdk destroy
```

CDK will ask for confirmation. Type `y`. CloudFormation will delete all resources in the correct order. Because we set `RemovalPolicy.DESTROY` and `autoDeleteObjects: true`, the S3 bucket will also be emptied and deleted.

> ⚠️ Remind students: if they leave the stack running, API Gateway and Lambda have no idle cost, but if they uploaded files to S3 there will be storage charges. Always destroy demo resources.

---

### What Students Built - Goal

Recap everything that was created from a few lines of TypeScript:

- An S3 bucket with AES-256 encryption, blocked public access, and lifecycle rules
- A Lambda function with bundled TypeScript, 256 MB memory, 30-second timeout
- An API Gateway REST API with CORS and Lambda proxy integration
- An IAM execution role with least-privilege S3 permissions
- CloudWatch Log Groups for Lambda logs
- A CDK bootstrap stack for future deployments
- Unit tests that validate all of the above

---


### Key Commands Reference

| Command | What it does |
|---------|-------------|
| `npx projen` | Regenerate all config files from `.projenrc.ts` |
| `npm test` | Run all Jest tests locally (no AWS needed) |
| `npx cdk synth` | Synthesize CloudFormation template to `cdk.out/` |
| `npx cdk diff` | Show what will change before deploying |
| `npx cdk deploy` | Deploy stack to AWS |
| `npx cdk destroy` | Delete all stack resources from AWS |
| `npx cdk doctor` | Check CDK environment for common issues |

---

### Official Documentation

- [AWS CDK Developer Guide](https://docs.aws.amazon.com/cdk/v2/guide/home.html)
- [CDK API Reference](https://docs.aws.amazon.com/cdk/api/v2/docs/aws-cdk-lib)
- [Projen Documentation](https://projen.io)
- [AWS CDK Workshop (official)](https://cdkworkshop.com)