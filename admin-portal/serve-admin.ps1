# Bhoomi99 - Separate Authorized Admin Portal Server (Port 8081)
# Run in PowerShell: .\admin-portal\serve-admin.ps1

$port = 8081
$url = "http://localhost:$port/"
$rootFolder = Split-Path -Parent $PSScriptRoot
$adminFolder = $PSScriptRoot

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  Bhoomi99 ADMIN PORTAL (Authorized Access Only)" -ForegroundColor Yellow
Write-Host "  Separate Website running at $url" -ForegroundColor Green
Write-Host "  Press Ctrl+C to stop" -ForegroundColor Red
Write-Host "==========================================================" -ForegroundColor Cyan

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($url)

try {
    $listener.Start()
    Start-Process $url

    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response

        $localPath = $request.Url.LocalPath.TrimStart('/')
        if ([string]::IsNullOrEmpty($localPath) -or $localPath -eq '/') {
            $localPath = 'index.html'
        }

        $filePath = Join-Path $adminFolder $localPath
        if (-not (Test-Path $filePath -PathType Leaf)) {
            $filePath = Join-Path $rootFolder $localPath
        }

        if (Test-Path $filePath -PathType Leaf) {
            $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
            $mime = switch ($ext) {
                '.html' { 'text/html; charset=utf-8' }
                '.css'  { 'text/css; charset=utf-8' }
                '.js'   { 'application/javascript; charset=utf-8' }
                '.json' { 'application/json; charset=utf-8' }
                default { 'application/octet-stream' }
            }
            $bytes = [System.IO.File]::ReadAllBytes($filePath)
            $response.ContentType = $mime
            $response.ContentLength64 = $bytes.Length
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
            $response.StatusCode = 404
            $buffer = [System.Text.Encoding]::UTF8.GetBytes("404 - Not Found")
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
        }
        $response.Close()
    }
}
finally {
    $listener.Stop()
}
