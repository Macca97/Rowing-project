import asyncio
import websockets.client
from websockets.asyncio.client import connect
import json
import time
import os

async def main():
  async with connect(os.environ.get("WEBSOCKET_API_ENDPOINT", "")) as websocket:
      print(f"Connected to WebSocket API")
      with open("row.json", "r") as f:
          x = f.readlines()
          for line in x:
              print(line)
              await websocket.send(
                json.dumps({"action": "sendData", "message": line})
              )
              time.sleep(0.5)

asyncio.run(main())