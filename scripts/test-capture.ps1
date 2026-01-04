# Test FFmpeg Capture
# Captura 30 segundos del stream de Kick

Write-Host "=== FFmpeg Capture Test ===" -ForegroundColor Green
Write-Host ""

# FFmpeg path
$ffmpegPath = "C:\Users\Trabajo\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-8.0.1-full_build\bin\ffmpeg.exe"

# HLS URL (será generada por el script de Node.js)
$hlsUrl = Get-Content -Path ".\data\hls_url.txt" -ErrorAction SilentlyContinue

if (-not $hlsUrl) {
    Write-Host "ERROR: No HLS URL found" -ForegroundColor Red
    Write-Host "Run: npm run test:kick first to get the HLS URL" -ForegroundColor Yellow
    exit 1
}

Write-Host "HLS URL: $hlsUrl" -ForegroundColor Cyan
Write-Host ""
Write-Host "Capturing 30 seconds of video..." -ForegroundColor Yellow
Write-Host ""

# Capturar 30 segundos con headers necesarios para evitar 403
& $ffmpegPath `
    -user_agent "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" `
    -referer "https://kick.com/" `
    -headers "Origin: https://kick.com`r`n" `
    -i "$hlsUrl" `
    -c copy -t 30 -y test-capture.mp4

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "✅ SUCCESS: Video captured successfully!" -ForegroundColor Green
    Write-Host "File: test-capture.mp4" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Next: Review the video to confirm quality" -ForegroundColor Yellow
} else {
    Write-Host ""
    Write-Host "❌ FAILED: FFmpeg error" -ForegroundColor Red
}
