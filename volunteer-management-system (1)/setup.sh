#!/bin/bash

echo "🚀 VolunteerHub Setup Script"
echo "============================\n"

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first:"
    echo "   - Visit: https://docs.docker.com/get-docker/"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first:"
    echo "   - Visit: https://docs.docker.com/compose/install/"
    exit 1
fi

echo "✅ Docker and Docker Compose found\n"

# Stop any existing containers
echo "🛑 Stopping existing containers..."
docker-compose down

# Build and start containers
echo "\n🔨 Building containers..."
docker-compose build

echo "\n🚀 Starting VolunteerHub..."
docker-compose up -d

echo "\n⏳ Waiting for services to start..."
sleep 10

echo "\n✅ VolunteerHub is running!"
echo "============================\n"
echo "📱 Frontend: http://localhost:3000"
echo "🔧 Backend API: http://localhost:8001"
echo "📊 API Docs: http://localhost:8001/docs"
echo "\n💡 To stop: docker-compose down"
echo "💡 To view logs: docker-compose logs -f"
echo "\n🎉 Happy volunteering!"