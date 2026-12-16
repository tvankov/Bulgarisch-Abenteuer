$ErrorActionPreference = 'Stop'
$port = 43167
$address = "http://127.0.0.1:$port/"
$serverPath = Join-Path $PSScriptRoot 'serve-app.js'

$node = Get-Command node -ErrorAction Stop
$isRunning = Test-NetConnection -ComputerName 127.0.0.1 -Port $port -InformationLevel Quiet -WarningAction SilentlyContinue
if (-not $isRunning) {
    Start-Process -FilePath $node.Source -ArgumentList ('"{0}"' -f $serverPath) -WindowStyle Hidden
    for ($attempt = 0; $attempt -lt 20; $attempt++) {
        Start-Sleep -Milliseconds 250
        $isRunning = Test-NetConnection -ComputerName 127.0.0.1 -Port $port -InformationLevel Quiet -WarningAction SilentlyContinue
        if ($isRunning) { break }
    }
}

if (-not $isRunning) {
    throw 'The local app server did not start. Check that Node.js is installed.'
}

Start-Process $address
