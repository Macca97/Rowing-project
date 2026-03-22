FROM python:3.11-slim

# Install dependencies for rpi_ws281x
RUN apt-get update && apt-get install -y build-essential python3-dev git cmake libusb-1.0-0-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements first for better caching
COPY requirements.txt .
RUN pip install awsiotsdk --break-system-packages
RUN pip install --no-cache-dir -r requirements.txt

WORKDIR /home/pi/backend
# Command to run the application
#CMD ["python", "main.py"]
