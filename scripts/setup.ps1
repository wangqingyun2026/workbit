Write-Host "=== PM System Setup ===" -ForegroundColor Cyan
Write-Host ""

Write-Host "1. Installing dependencies..." -ForegroundColor Yellow
npm install
Write-Host ""

Write-Host "2. Setting up database..." -ForegroundColor Yellow
Copy-Item .env.example .env -ErrorAction SilentlyContinue
Write-Host "   Edit .env with your database credentials, then run:" -ForegroundColor Gray
Write-Host "   npx prisma migrate dev --name init" -ForegroundColor White
Write-Host "   npx prisma db seed" -ForegroundColor White
Write-Host ""

Write-Host "3. Creating uploads directory..." -ForegroundColor Yellow
New-Item -ItemType Directory -Force -Path uploads | Out-Null
Write-Host ""

Write-Host "4. Setup complete! Run: npm run dev" -ForegroundColor Green
Write-Host "   Default login: admin@company.com / admin123" -ForegroundColor Gray
