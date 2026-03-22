import { APIGatewayProxyHandler } from 'aws-lambda';
import { DynamoDB, ApiGatewayManagementApi } from 'aws-sdk';

const dynamoDB = new DynamoDB.DocumentClient();
const tableName = process.env.TABLE_NAME || 'RowingData';

export const handler: APIGatewayProxyHandler = async (event) => {
  console.log('Message event:', JSON.stringify(event, null, 2));
  
  const connectionId = event.requestContext.connectionId;
  const domain = event.requestContext.domainName;
  const stage = event.requestContext.stage;
  
  // Create API Gateway management API client
  const apiGateway = new ApiGatewayManagementApi({
    endpoint: `${domain}/${stage}`
  });
  
  try {
    const body = JSON.parse(event.body || '{}');
    
    // If this is data from rowing machine, store it in DynamoDB
    if (body.data && body.sessionId) {
      const item = {
        id: `data_${connectionId}_${Date.now()}`,
        connectionId,
        sessionId: body.sessionId,
        type: 'DATA',
        timestamp: Date.now(),
        data: body.data
      };
      
      await dynamoDB.put({
        TableName: tableName,
        Item: item
      }).promise();
      
      // Acknowledge receipt of data
      await apiGateway.postToConnection({
        ConnectionId: connectionId,
        Data: JSON.stringify({ 
          message: 'Data received',
          timestamp: Date.now() 
        })
      }).promise();
    }
    else {
      // Echo back message as acknowledgment
      await apiGateway.postToConnection({
        ConnectionId: connectionId,
        Data: JSON.stringify({ 
          message: 'Received message',
          timestamp: Date.now(),
          receivedData: body 
        })
      }).promise();
    }
    
    return {
      statusCode: 200,
      body: 'Message processed'
    };
  } catch (error) {
    console.error('Error processing message:', error);
    
    // If the client disconnected, we'll get a 410 GONE error
    if (error.statusCode === 410) {
      // Clean up the disconnected client
      await dynamoDB.delete({
        TableName: tableName,
        Key: { id: connectionId }
      }).promise();
    }
    
    return {
      statusCode: 500,
      body: 'Failed to process message: ' + JSON.stringify(error)
    };
  }
};