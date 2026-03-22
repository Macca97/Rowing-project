// Import AWS SDK v3 for IoT Data Plane
const { IoTDataPlaneClient, PublishCommand } = require('@aws-sdk/client-iot-data-plane');

// Initialize the IoT Data client
const iotClient = new IoTDataPlaneClient({
  region: process.env.AWS_REGION,
  endpoint: process.env.IOT_ENDPOINT
});

exports.handler = async (event) => {
  try {
    const body = JSON.parse(event.body || '{}');
    const topic = process.env.IOT_TOPIC;

    const publishCommand = new PublishCommand({
      topic: topic,
      payload: Buffer.from(JSON.stringify(body)),
      qos: 0
    });

    await iotClient.send(publishCommand);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Message published to IoT topic' })
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Failed to publish message' })
    };
  }
};