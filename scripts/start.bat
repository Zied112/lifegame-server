@echo off
echo 🚀 Starting LifeGame API Server...
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

REM Check if MongoDB is running
echo 🔍 Checking MongoDB connection...
mongosh --eval "db.runCommand('ping')" --quiet >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  MongoDB is not running or not accessible
    echo Please start MongoDB service or check connection string in .env
    echo.
    echo Continuing anyway... (you can use MongoDB Atlas)
)

REM Install dependencies if node_modules doesn't exist
if not exist "node_modules" (
    echo 📦 Installing dependencies...
    npm install
    if %errorlevel% neq 0 (
        echo ❌ Failed to install dependencies
        pause
        exit /b 1
    )
)

REM Check if .env file exists
if not exist ".env" (
    echo ⚠️  .env file not found, copying from .env.example
    copy .env.example .env
    echo ✅ Created .env file - please review and update as needed
)

REM Run database setup
echo 🔧 Setting up database...
node scripts/setup.js
if %errorlevel% neq 0 (
    echo ❌ Database setup failed
    pause
    exit /b 1
)

echo.
echo 🎉 Setup complete! Starting server...
echo.

REM Start the server
npm run dev

pause
