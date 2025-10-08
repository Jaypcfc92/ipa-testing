import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

const REGION = process.env.AWS_REGION ?? 'us-east-1';

// eslint-disable-next-line no-console
console.log(process.env.DYNAMO_TABLE, process.env.AWS_KEY);

const dynamoDbClient = new DynamoDBClient({
  region: REGION,
  credentials: {
    accessKeyId: process.env.AWS_KEY ?? 'AKIA3FLD55ID6K4ZWOU3',
    secretAccessKey:
      process.env.AWS_SECRET ?? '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',
  },
});

const dynamoDbDocumentClient = DynamoDBDocumentClient.from(dynamoDbClient);

export default dynamoDbDocumentClient;
