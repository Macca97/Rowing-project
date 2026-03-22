import { APIGatewayProxyHandler } from 'aws-lambda';
import { DynamoDB } from 'aws-sdk';

const dynamoDB = new DynamoDB.DocumentClient();
const tableName = process.env.TABLE_NAME || 'RowingData';

export const handler: APIGatewayProxyHandler = async (event) => {
  console.log('Disconnect event:', JSON.stringify(event, null, 2));

  const connectionId = event.requestContext.connectionId;
  
  try {
    // Remove the connection ID from the database
    await dynamoDB.delete({
      TableName: tableName,
      Key: {
        id: connectionId
      }
    }).promise();
    
    return {
      statusCode: 200,
      body: 'Disconnected'
    };
  } catch (error) {
    console.error('Error disconnecting:', error);
    return {
      statusCode: 500,
      body: 'Failed to disconnect: ' + JSON.stringify(error)
    };
  }
};