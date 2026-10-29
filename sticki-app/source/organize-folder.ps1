# Stiki-Wiki — Folder Organizer
# Run this AFTER the installer .exe is built to set up the clean folder structure

$root = "G:\Stiki-Wiki\sticki-app"
$releaseExe = "G:\Stiki-Wiki\sticki-app\release\1.0.0\Stiki-Wiki-Setup-1.0.0.exe"
$sourceFolder = "G:\Stiki-Wiki\sticki-app\source"

Write-Host "Checking for installer..." -ForegroundColor Cyan

if (-not (Test-Path $releaseExe)) {
    Write-Host "ERROR: $releaseExe not found. Build must complete first." -ForegroundColor Red
    exit 1
}

Write-Host "Found installer. Starting folder reorganization..." -ForegroundColor Green

# 1. Create source folder if not already there
if (-not (Test-Path $sourceFolder)) {
    New-Item -ItemType Directory -Path $sourceFolder | Out-Null
    Write-Host "Created: source\" -ForegroundColor DarkGray
}

# 2. Copy installer .exe to root of sticki-app
$destExe = "$root\Stiki-Wiki-Setup-1.0.0.exe"
Copy-Item $releaseExe $destExe -Force
Write-Host "Copied installer to: sticki-app\Stiki-Wiki-Setup-1.0.0.exe" -ForegroundColor Green

# 3. Move all source/dev files into source\
$itemsToMove = @(
    "electron", "src", "public", "installer", "build", "dist", "neon",
    "index.html", "note.html", "package.json", "package-lock.json",
    "vite.config.ts", "tsconfig.json", "tsconfig.app.json", "tsconfig.node.json",
    "tsconfig.tsbuildinfo", "tailwind.config.js", "postcss.config.js",
    "electron-builder.json", ".env", ".env.example", ".gitignore",
    ".oxlintrc.json", "vitest.config.ts", "vitest.config.js", "README.md"
)

foreach ($item in $itemsToMove) {
    $src = "$root\$item"
    if (Test-Path $src) {
        Move-Item $src "$sourceFolder\$item" -Force
        Write-Host "Moved: $item -> source\$item" -ForegroundColor DarkGray
    }
}

# Also move node_modules (large but needed for source builds)
if (Test-Path "$root\node_modules") {
    Write-Host "Moving node_modules (this may take a moment)..." -ForegroundColor Yellow
    Move-Item "$root\node_modules" "$sourceFolder\node_modules" -Force
    Write-Host "Moved: node_modules -> source\node_modules" -ForegroundColor DarkGray
}

# Move the release folder into source too (keep build artifacts there)
if (Test-Path "$root\release") {
    Move-Item "$root\release" "$sourceFolder\release" -Force
    Write-Host "Moved: release\ -> source\release\" -ForegroundColor DarkGray
}

Write-Host ""
Write-Host "Done! Your sticki-app folder now contains:" -ForegroundColor Cyan
Write-Host "  Stiki-Wiki-Setup-1.0.0.exe  <- Double-click to install!" -ForegroundColor Yellow
Write-Host "  source\                      <- All app files" -ForegroundColor DarkGray
Write-Host ""
Get-ChildItem $root | Select-Object Name, @{N='Type';E={if($_.PSIsContainer){'Folder'}else{'File'}}}, @{N='Size';E={if(-not $_.PSIsContainer){"{0:N0} KB" -f ($_.Length/1KB)}else{''}}} | Format-Table -AutoSize
