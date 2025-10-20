@echo off
echo 🚀 VolunteerHub Setup Script
echo ============================
echo.

REM Check if Docker is installed
docker --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Docker is not installed. Please install Docker Desktop first:
    echo    - Visit: https://docs.docker.com/desktop/install/windows-install/
    pause
    exit /b 1
)

docker-compose --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Docker Compose is not installed. Please install Docker Desktop which includes Compose.
    pause
    exit /b 1
)

echo ✅ Docker and Docker Compose found
echo.

REM Stop any existing containers
echo 🛑 Stopping existing containers...
docker-compose down

REM Build and start containers
echo.
echo 🔨 Building containers...
docker-compose build

echo.
echo 🚀 Starting VolunteerHub...
docker-compose up -d

echo.
echo ⏳ Waiting for services to start...
timeout /t 10 /nobreak >nul

echo.
echo ✅ VolunteerHub is running!
echo ============================
echo.
echo 📱 Frontend: http://localhost:3000
echo 🔧 Backend API: http://localhost:8001
echo 📊 API Docs: http://localhost:8001/docs
echo.
echo 💡 To stop: docker-compose down
echo 💡 To view logs: docker-compose logs -f
echo.
echo 🎉 Happy volunteering!
pause