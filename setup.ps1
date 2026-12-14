. "$PSScriptRoot\scripts\common.ps1"
$m=Find-MavenBinary
if([int](node -p 'process.versions.node.split(".")[0]') -lt 22){throw 'Use Node 24'}
if((javac -version) -notmatch 'javac 21'){throw 'Use JDK 21'}
python -c "import sys; assert sys.version_info >= (3,12)"
if($LASTEXITCODE){throw 'Use Python 3.12+'}
New-Item -ItemType Directory -Force .local | Out-Null
if(!(Test-Path .env)){
 if(!(Test-Path "$pg\pg_ctl.exe")){
  npm.cmd install --prefix .local --ignore-scripts @embedded-postgres/windows-x64@19.0.0-beta.20
  if($LASTEXITCODE){throw 'PostgreSQL install failed'}
 }
 $pw=[guid]::NewGuid().ToString('N')
 Set-Content .local/pw $pw -Encoding ascii
 & "$pg\initdb.exe" -D .local/pg -U futurepath --pwfile=.local/pw -A scram-sha-256 -E UTF8 --locale=C
 if($LASTEXITCODE){throw 'Database initialization failed'}
 Set-Content .env -Encoding ascii -Value @(
 'DB_URL=jdbc:postgresql://127.0.0.1:55432/postgres','DB_USER=futurepath',"DB_PASSWORD=$pw","ENGINE_KEY=$([guid]::NewGuid().ToString('N'))",'LOCAL_MODE=true','DOCS=true')
}
if(!(Test-Path .venv/Scripts/python.exe)){python -m venv .venv}
& .\.venv\Scripts\python.exe -m pip install -r ai-engine/requirements.lock
if($LASTEXITCODE){throw 'Python install failed'}
Push-Location frontend
try{
 if(!(Test-Path node_modules) -or !(Test-Path ../.local/npm.hash) -or ((Get-Content ../.local/npm.hash) -ne (Get-FileHash package-lock.json).Hash)){
 npm.cmd ci
 if($LASTEXITCODE){throw 'npm ci failed'}
 (Get-FileHash package-lock.json).Hash | Set-Content ../.local/npm.hash
 }
 npm.cmd run build
 if($LASTEXITCODE){throw 'Frontend build failed'}
}finally{Pop-Location}
& $m -ntp -f backend-java/pom.xml package
if($LASTEXITCODE){throw 'Maven build failed'}
