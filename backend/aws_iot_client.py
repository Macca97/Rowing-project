import json
import logging
import os
from awscrt import mqtt
from awsiot import mqtt_connection_builder
import asyncio

logger = logging.getLogger(__name__)

class AWSIoTClient:
    """Client for AWS IoT Core MQTT messaging"""
    
    def __init__(self, endpoint, client_id=None, cert_dir=None):
        """
        Initialize AWS IoT client
        
        Args:
            endpoint (str): AWS IoT endpoint
            client_id (str, optional): Client ID for MQTT connection
            cert_dir (str, optional): Directory containing certificates
        """
        self.endpoint = endpoint
        self.client_id = client_id or f"admin-api-{os.urandom(4).hex()}"
        
        # Get certificate directory
        cert_dir = cert_dir or os.environ.get("CERT_DIR", "certs")
        
        # Define certificate paths
        self.cert_filepath = os.path.join(cert_dir, "erg-certificate.pem.crt")
        self.key_filepath = os.path.join(cert_dir, "erg-private.pem.key")
        self.ca_filepath = os.path.join(cert_dir, "AmazonRootCA1.pem")
        
        # Initialize connection
        self._initialize_connection()
    
    def _initialize_connection(self):
        """Initialize MQTT connection to AWS IoT Core"""
        try:
            self.mqtt_connection = mqtt_connection_builder.mtls_from_path(
                endpoint=self.endpoint,
                cert_filepath=self.cert_filepath,
                pri_key_filepath=self.key_filepath,
                client_id=self.client_id,
                ca_filepath=self.ca_filepath,
                http_proxy_options=None,
            )
            
            # Connect
            connect_future = self.mqtt_connection.connect()
            connect_result = connect_future.result()
            logger.info(f"Connected to AWS IoT Core: {connect_result}")
            
        except Exception as e:
            logger.error(f"Failed to connect to AWS IoT Core: {str(e)}")
            raise
    
    async def publish(self, topic, payload):
        """
        Publish a message to an MQTT topic
        
        Args:
            topic (str): MQTT topic
            payload (dict): Message payload
            
        Returns:
            dict: Publish result
        """
        try:
            # Convert payload to JSON string
            message = json.dumps(payload)
            
            # Publish message
            publish_future = self.mqtt_connection.publish(
                topic=topic,
                payload=message,
                qos=mqtt.QoS.AT_LEAST_ONCE
            )
            
            # Wait for publish to complete
            publish_result = publish_future.result()
            logger.info(f"Published to {topic}: {message}")
            
            return publish_result
            
        except Exception as e:
            logger.error(f"Failed to publish to {topic}: {str(e)}")
            raise