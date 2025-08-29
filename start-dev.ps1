# RIDEHUB Development Startup Script
# PowerShell script to start both backend and frontend servers

Write-Host "🚀 Starting RIDEHUB Development Environment..." -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green

# Check if Node.js is installed
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js version: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js is not installed. Please install Node.js first." -ForegroundColor Red
    exit 1
}

# Check if npm is installed
try {
    $npmVersion = npm --version
    Write-Host "✅ npm version: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ npm is not installed. Please install npm first." -ForegroundColor Red
    exit 1
}

# Check if MongoDB is running
try {
    $mongoStatus = Get-Service -Name "MongoDB" -ErrorAction SilentlyContinue
    if ($mongoStatus -and $mongoStatus.Status -eq "Running") {
        Write-Host "✅ MongoDB is running" -ForegroundColor Green
    } else {
        Write-Host "⚠️  MongoDB service not found or not running" -ForegroundColor Yellow
        Write-Host "   Please ensure MongoDB is installed and running" -ForegroundColor Yellow
        Write-Host "   You can start it manually or install MongoDB as a service" -ForegroundColor Yellow
    }
} catch {
    Write-Host "⚠️  Could not check MongoDB status" -ForegroundColor Yellow
}

# Function to check if a port is in use
function Test-Port {
    param([int]$Port)
    try {
        $connection = Test-NetConnection -ComputerName localhost -Port $Port -InformationLevel Quiet
        return $connection
    } catch {
        return $false
    }
}

# Check if ports are available
$backendPort = 5000
$frontendPort = 3000

if (Test-Port -Port $backendPort) {
    Write-Host "❌ Port $backendPort is already in use" -ForegroundColor Red
    Write-Host "   Please stop any service using port $backendPort" -ForegroundColor Red
    exit 1
}

if (Test-Port -Port $frontendPort) {
    Write-Host "❌ Port $frontendPort is already in use" -ForegroundColor Red
    Write-Host "   Please stop any service using port $frontendPort" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Ports are available" -ForegroundColor Green

# Check if .env file exists in server directory
$envFile = "server\.env"
if (-not (Test-Path $envFile)) {
    Write-Host "⚠️  .env file not found in server directory" -ForegroundColor Yellow
    Write-Host "   Creating .env file with default values..." -ForegroundColor Yellow
    
    $envContent = @"
# RIDEHUB Server Environment Configuration
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/ridehub
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
"@
    
    $envContent | Out-File -FilePath $envFile -Encoding UTF8
    Write-Host "✅ Created .env file with default configuration" -ForegroundColor Green
}

# Check if node_modules exist in server directory
if (-not (Test-Path "server\node_modules")) {
    Write-Host "📦 Installing server dependencies..." -ForegroundColor Yellow
    Set-Location server
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Failed to install server dependencies" -ForegroundColor Red
        exit 1
    }
    Set-Location ..
    Write-Host "✅ Server dependencies installed" -ForegroundColor Green
}

# Check if node_modules exist in client directory
if (-not (Test-Path "client\node_modules")) {
    Write-Host "📦 Installing client dependencies..." -ForegroundColor Yellow
    Set-Location client
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Failed to install client dependencies" -ForegroundColor Red
        exit 1
    }
    Set-Location ..
    Write-Host "✅ Client dependencies installed" -ForegroundColor Green
}

# Function to start backend server
function Start-BackendServer {
    Write-Host "🚀 Starting backend server..." -ForegroundColor Yellow
    Set-Location server
    
    # Start the server in a new PowerShell window
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "Write-Host '🔧 Starting RIDEHUB Backend Server...' -ForegroundColor Green; npm run dev"
    
    Set-Location ..
    Start-Sleep -Seconds 3
}

# Function to start frontend server
function Start-FrontendServer {
    Write-Host "🚀 Starting frontend server..." -ForegroundColor Yellow
    Set-Location client
    
    # Start the server in a new PowerShell window
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "Write-Host '🎨 Starting RIDEHUB Frontend Server...' -ForegroundColor Green; npm start"
    
    Set-Location ..
    Start-Sleep -Seconds 3
}

# Function to wait for server to be ready
function Wait-ForServer {
    param([string]$Url, [string]$ServerName)
    
    $maxAttempts = 30
    $attempt = 0
    
    Write-Host "⏳ Waiting for $ServerName to be ready..." -ForegroundColor Yellow
    
    while ($attempt -lt $maxAttempts) {
        try {
            $response = Invoke-WebRequest -Uri $Url -TimeoutSec 5 -ErrorAction SilentlyContinue
            if ($response.StatusCode -eq 200) {
                Write-Host "✅ $ServerName is ready!" -ForegroundColor Green
                return $true
            }
        } catch {
            # Server not ready yet
        }
        
        $attempt++
        Start-Sleep -Seconds 2
    }
    
    Write-Host "❌ $ServerName failed to start within expected time" -ForegroundColor Red
    return $false
}

# Start servers
Start-BackendServer
Start-FrontendServer

# Wait for servers to be ready
$backendReady = Wait-ForServer -Url "http://localhost:5000/api/health" -ServerName "Backend Server"
$frontendReady = Wait-ForServer -Url "http://localhost:3000" -ServerName "Frontend Server"

if ($backendReady -and $frontendReady) {
    Write-Host ""
    Write-Host "🎉 RIDEHUB Development Environment is Ready!" -ForegroundColor Green
    Write-Host "================================================" -ForegroundColor Green
    Write-Host "📱 Frontend: http://localhost:3000" -ForegroundColor Cyan
    Write-Host "🔧 Backend API: http://localhost:5000" -ForegroundColor Cyan
    Write-Host "📊 Health Check: http://localhost:5000/api/health" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "📝 Available Scripts:" -ForegroundColor Yellow
    Write-Host "   • Backend: npm run dev (server directory)" -ForegroundColor White
    Write-Host "   • Frontend: npm start (client directory)" -ForegroundColor White
    Write-Host "   • Database: npm run seed (server directory)" -ForegroundColor White
    Write-Host ""
    Write-Host "🔑 Default Test Accounts:" -ForegroundColor Yellow
    Write-Host "   • Rider: rider@test.com / password123" -ForegroundColor White
    Write-Host "   • Driver: driver@test.com / password123" -ForegroundColor White
    Write-Host ""
    Write-Host "💡 Tips:" -ForegroundColor Yellow
    Write-Host "   • Press Ctrl+C in server windows to stop servers" -ForegroundColor White
    Write-Host "   • Check the README.md for detailed documentation" -ForegroundColor White
    Write-Host "   • Use 'npm run seed' to populate database with sample data" -ForegroundColor White
    Write-Host ""
    Write-Host "Happy coding! 🚀" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "❌ Failed to start development environment" -ForegroundColor Red
    Write-Host "   Please check the error messages above and try again" -ForegroundColor Red
    exit 1
}

# Keep the script running
Write-Host ""
Write-Host "Press any key to exit..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
