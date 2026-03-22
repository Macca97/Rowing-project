import boto3
import json
import os
import uuid
from datetime import datetime
from decimal import Decimal

# Initialize DynamoDB client
dynamodb = boto3.resource("dynamodb")


class DecimalEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, Decimal):
            return str(obj)
        if isinstance(obj, float):
            return str(Decimal(str(obj)))
        return super(DecimalEncoder, self).default(obj)


class DynamoHandler:
    def __init__(self, table_name=None):
        self.table_name = table_name or os.environ.get("DYNAMODB_TABLE", "rowingpose")
        self.table = dynamodb.Table(self.table_name)

    def save_rowing_data(self, data):
        """
        Save rowing data to DynamoDB

        Args:
            data (dict): Rowing data dictionary containing metrics

        Returns:
            dict: Response from DynamoDB
        """
        # Add metadata
        item = data.copy()

        def convert_floats(obj):
            if isinstance(obj, dict):
                return {k: convert_floats(v) for k, v in obj.items()}
            elif isinstance(obj, list):
                return [convert_floats(v) for v in obj]
            elif isinstance(obj, float):
                return Decimal(str(obj))
            return obj

        item = convert_floats(item)
        # item["sessionId"] = str(uuid.uuid4())
        # item["timestamp"] = datetime.utcnow().isoformat()

        # # Store power_curve as string to save space and avoid list limitations
        # if 'power_curve' in item:
        #     item['power_curve'] = json.dumps(item['power_curve'])

        # Save to DynamoDB
        print(json.dumps(item, cls=DecimalEncoder))
        response = self.table.put_item(Item=item)
        return response
