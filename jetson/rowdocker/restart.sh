#!/bin/bash
echo "Stopping containers..."
sudo docker-compose down
sleep 1

echo "Killing processes..."
sudo pkill -f nvargus
sudo pkill -f main.py
sleep 1

echo "Restarting nvargus daemon..."
sudo systemctl restart nvargus-daemon
sleep 1

echo "Starting containers..."
sudo docker-compose up -d
sleep 1

echo "Showing logs..."
sudo docker-compose logs -f
