import json
import boto3
import os

# Initialize the Bedrock client
bedrock_runtime = boto3.client("bedrock-runtime", region_name="us-west-2")


def lambda_handler(event, context):
    """
    Lambda function to generate coaching text using AWS Bedrock Converse API
    based on rowing metrics data from two players.

    Parameters:
    event (dict): Contains the current and historical metrics data for both players
    context (LambdaContext): AWS Lambda context object

    Returns:
    dict: API Gateway response with generated text
    """
    try:
        # Parse the incoming request body
        body = event.get("body", "{}")

        # Extract metrics data for both players
        current_metrics_player1 = body.get("currentMetricsPlayer1", {})
        previous_metrics_player1 = body.get("previousMetricsPlayer1", {})

        current_metrics_player2 = body.get("currentMetricsPlayer2", {})
        previous_metrics_player2 = body.get("previousMetricsPlayer2", {})


        ### Place holder: Get video angle data from ddb

        # Prepare the prompt for Bedrock
        prompt = prepare_prompt(current_metrics_player1, previous_metrics_player1, current_metrics_player2, previous_metrics_player2)

        # Call Bedrock Converse API
        response = call_bedrock_converse(prompt)
        response = response.replace('\u2014', '')


        # Return the generated text
        return {
            "statusCode": 200,
            "headers": {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "OPTIONS,POST",
            },
            "body": json.dumps({"text": response}),
        }
    except Exception as e:
        print(f"Error: {str(e)}")
        return {
            "statusCode": 500,
            "headers": {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*",
            },
            "body": json.dumps({"error": str(e)}),
        }


def prepare_prompt(current_metrics_player1, previous_metrics_player1, current_metrics_player2, previous_metrics_player2):
    """
    Prepare a prompt for Bedrock based on rowing metrics from both players

    Parameters:
    current_metrics (dict): Dict containing current rowing performance metrics for both players
    previous_metrics (dict): Dict containing historical rowing performance metrics for both players

    Returns:
    str: The formatted prompt
    """
    # Extract relevant current metrics for player 1
    player1_stroke_rate = current_metrics_player1.get("strokeRate", "N/A")
    player1_power = current_metrics_player1.get("power", "N/A")
    player1_split = current_metrics_player1.get("split", "N/A")
    player1_distance = current_metrics_player1.get("distance", "N/A")
    player1_workoutstatus = current_metrics_player1.get("workoutstatus", "Not Started")
    
    # Extract relevant current metrics for player 2
    player2_stroke_rate = current_metrics_player2.get("strokeRate", "N/A")
    player2_power = current_metrics_player2.get("power", "N/A")
    player2_split = current_metrics_player2.get("split", "N/A")
    player2_distance = current_metrics_player2.get("distance", "N/A")
    player2_workoutstatus = current_metrics_player2.get("workoutstatus", "Not Started")

    # Start building the prompt with current metrics for both players
    prompt = f"""Based on the following current rowing metrics for two players in a race, provide coaching feedback:
    
    PLAYER 1 CURRENT METRICS:
    - Stroke Rate: {player1_stroke_rate} strokes/min
    - Power: {player1_power} watts
    - Split: {player1_split} /500m
    - Distance: {player1_distance} meters
    - Workout Status: {player1_workoutstatus}
    
    PLAYER 2 CURRENT METRICS:
    - Stroke Rate: {player2_stroke_rate} strokes/min
    - Power: {player2_power} watts
    - Split: {player2_split} /500m
    - Distance: {player2_distance} meters
    - Workout Status: {player2_workoutstatus}
    """

    # Add historical data for both players if available
    player1_history = previous_metrics_player1
    player2_history = previous_metrics_player2
    
    if player1_history and len(player1_history) > 1:
        prompt += "\n\nPLAYER 1 HISTORICAL METRICS (from oldest to most recent, excluding current):\n"
        for i, metrics in enumerate(player1_history[:-1]):
            prompt += f"""
    Reading {i + 1}:
    - Stroke Rate: {metrics.get("strokeRate", "N/A")} strokes/min
    - Power: {metrics.get("power", "N/A")} watts
    - Split: {metrics.get("split", "N/A")} /500m
    - Distance: {metrics.get("distance", "N/A")} meters
    - Timestamp: {metrics.get("timestamp", "N/A")}
    """
    
    if player2_history and len(player2_history) > 1:
        prompt += "\n\nPLAYER 2 HISTORICAL METRICS (from oldest to most recent, excluding current):\n"
        for i, metrics in enumerate(player2_history[:-1]):
            prompt += f"""
    Reading {i + 1}:
    - Stroke Rate: {metrics.get("strokeRate", "N/A")} strokes/min
    - Power: {metrics.get("power", "N/A")} watts
    - Split: {metrics.get("split", "N/A")} /500m
    - Distance: {metrics.get("distance", "N/A")} meters
    - Timestamp: {metrics.get("timestamp", "N/A")}
    """

    # Add instructions for race-specific coaching
    prompt += """
    As an expert rowing coach, analyze both players' metrics and provide coaching feedback for this race:
    1. Compare the performance of both players
    2. Identify which player is ahead and by how much
    3. Provide specific technical advice for each player based on their metrics
    4. Suggest race strategies for both players

    Keep the response concise, motivational, and actionable. Acknowledge good performance and provide constructive feedback for areas that need improvement.

    If either player has completed the race (Workout Status is "Workout end", "Workout terminate", "Workout logged", or "Workout rearm"), congratulate them and provide final tips.
    
    If both players have no data or all metrics are at zero, they likely haven't started rowing yet. Make a motivational joke to get them moving.
    """

    return prompt


def call_bedrock_converse(prompt):
    """
    Call the AWS Bedrock Converse API with the prepared prompt

    Parameters:
    prompt (str): The formatted prompt to send to Bedrock

    Returns:
    str: The generated text response
    """
    print(prompt)
    # Default to Claude model if not specified
    model_id = os.environ.get(
        # "BEDROCK_MODEL_ID", "anthropic.claude-3-sonnet-20240229-v1:0"
        "BEDROCK_MODEL_ID",
        "us.amazon.nova-pro-v1:0",
    )

    response = bedrock_runtime.converse(
        modelId=model_id,
        # performanceConfig={"latency": "optimized"},
        system=[
            {
                "text": """
                    You are an olympic level rowing coach. Provide coaching feedback and suggestions based on the rowing metrics provided for two players in a race.
                    Things to consider: 
                        1. we want a 1:2 or 1:3 drive to recovery ratio for each stroke, recovery time is 3x. 
                        2. lowering your split/pace time should not impact force or power - this indicates to drive harder with your legs.
                        3. compare the performance of both rowers and provide specific advice for each.
                        4. mention which rower is ahead and by how much if there's a significant difference.
                    
                    keep it conversational and light
                    output only a few short sentences.
                    make sure these are very crisp, and short, as if you are yelling over the water
                    """
            }
        ],
        messages=[{"role": "user", "content": [{"text": prompt}]}],
    )

    # Extract the text from the response
    result = response["output"]["message"]["content"][0]["text"]
    return result
