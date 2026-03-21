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