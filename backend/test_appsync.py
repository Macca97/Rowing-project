import graphql
import datetime
import os


graphql.register_workout(
    appsync_url=os.environ.get("APPSYNC_URL", ""),
    workout={
     'timestamp': '2025-05-29T12:23:31.713659+00:00', 'player_id': '01JWE133777MH14PT95Q5WB304', 'player_id_name': 'Player 1', 'workout_id': '56b307e0-e506-4add-aade-131ce0183c7d', 'distance_goal': 100, 'time': '23.7', 'distance': '0.0', 'stroke_rate': '32', 'power': '241', 'pace': '113.24446922656091', 'calories': '6', 'workoutstatus': 10}
  
)