FROM --platform=linux/amd64 public.ecr.aws/docker/library/python:3.10.17-alpine3.21

WORKDIR /app

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8080

CMD [ "python", "./app.py"]