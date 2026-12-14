. "$PSScriptRoot\scripts\common.ps1"
if(!(Test-Path .env) -or !(Test-Path backend-java/target/futurepath-1.0.0.jar)){& "$PSScriptRoot\setup.ps1"}
Import-LocalConfig
foreach($port in 5173,8080,8000){if(Test-LocalPort $port){throw "Port $port is occupied. Check existing services first."}}
if($env:DB_URL -match '127.0.0.1:55432' -and !(Test-LocalPort 55432)){
 & "$pg\pg_ctl.exe" -D .local/pg -o "-h 127.0.0.1 -p 55432" -l .local/pg.log start
 if($LASTEXITCODE){throw 'Database failed to start'}
}
function Start-ProjectProcess($name,$exe,$arguments,$dir){
 $p=Start-Process -WindowStyle Hidden -FilePath $exe -ArgumentList $arguments -WorkingDirectory $dir -RedirectStandardOutput ".local/$name.log" -RedirectStandardError ".local/$name.err.log" -PassThru
 "$($p.Id),$($p.StartTime.Ticks)" | Set-Content ".local/$name.pid"
}
Start-ProjectProcess 'engine' "$PWD\.venv\Scripts\python.exe" '-m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-access-log' "$PWD\ai-engine"
$java=if($env:JAVA_HOME -and (Test-Path "$env:JAVA_HOME\bin\java.exe")){"$env:JAVA_HOME\bin\java.exe"}else{(Get-Command java.exe).Source}
Start-ProjectProcess 'api' $java '-Xmx256m -jar target/futurepath-1.0.0.jar' "$PWD\backend-java"
Start-ProjectProcess 'web' 'node.exe' 'node_modules/vite/bin/vite.js --host 127.0.0.1 --strictPort' "$PWD\frontend"
foreach($i in 1..90){
 if((Test-LocalPort 5173) -and (Test-LocalPort 8080) -and (Test-LocalPort 8000)){Write-Output 'http://127.0.0.1:5173';return}
 Start-Sleep -Seconds 1
}
throw 'Check logs under .local'

