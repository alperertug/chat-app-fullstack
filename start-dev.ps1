# Start both backend and frontend servers in parallel
Write-Host "Starting Chat App Backend and Frontend..." -ForegroundColor Green

# Start backend in a new window
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd chat-app-backend; npm run dev"

# Wait a bit for backend to start
Start-Sleep -Seconds 2

# Start frontend in a new window
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd chat-app-frontend; npm run dev"

Write-Host "`nBackend and Frontend are starting in separate windows..." -ForegroundColor Yellow
Write-Host "Backend: http://localhost:5000" -ForegroundColor Cyan
Write-Host "Frontend: http://localhost:3000" -ForegroundColor Cyan

