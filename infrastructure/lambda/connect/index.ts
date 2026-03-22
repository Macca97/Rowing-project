import { APIGatewayProxyHandler } from 'aws-lambda';
import { DynamoDB } from 'aws-sdk';

const dynamoDB = new DynamoDB.DocumentClient();
const tableName = process.env.TABLE_NAME || 'RowingData';

export const handler: APIGatewayProxyHandler = async (event) => {
  console.log('Connect event:', JSON.stringify(event, null, 2));

  const connectionId = event.requestContext.connectionId;
  
  try {
    // Store the connection ID in the database
    await dynamoDB.put({
      TableName: tableName,
      Item: {
        id: connectionId,
        type: 'CONNECTION',
        timestamp: Date.now(),
      }
    }).promise();
    
    return {
      statusCode: 200,
      body: 'Connected'
    };
  } catch (error) {
    console.error('Error connecting:', error);
    return {
      statusCode: 500,
      body: 'Failed to connect: ' + JSON.stringify(error)
    };
  }
};