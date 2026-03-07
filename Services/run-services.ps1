$config = Get-Content "services.json" | ConvertFrom-Json

$processes = @()

foreach ($svc in $config.services) {

    if ($svc.enabled -eq $true) {

        Write-Host "Starting $($svc.name)..."

        if ($svc.type -eq "node") {

            $dir = Split-Path $svc.path

            $p = Start-Process cmd `
                -ArgumentList "/c cd /d `"$dir`" && $($svc.command)" `
                -PassThru `
                -WindowStyle Normal

            $processes += $p
        }

        elseif ($svc.type -eq "python") {

            $dir = Split-Path $svc.path
            $venv = "$($svc.venv)\Scripts\activate"

            $p = Start-Process cmd `
                -ArgumentList "/c cd /d `"$dir`" && call `"$venv`" && $($svc.command)" `
                -PassThru `
                -WindowStyle Normal

            $processes += $p
        }
    }
}

Write-Host ""
Write-Host "Services running. Close this window or press ENTER to stop all."

try {
    Read-Host
}
finally {

    Write-Host "Stopping all services..."

    foreach ($p in $processes) {

        try {
            taskkill /PID $p.Id /T /F | Out-Null
        }
        catch {}
    }

    Write-Host "All services stopped."
}