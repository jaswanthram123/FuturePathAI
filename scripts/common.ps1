$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
$pg=Join-Path $PWD '.local\node_modules\@embedded-postgres\windows-x64\native\bin'
if (!(Test-Path "$pg\pg_ctl.exe") -and (Test-Path '..\..\work\node_modules\@embedded-postgres\windows-x64\native\bin\pg_ctl.exe')) {
 $pg=(Resolve-Path '..\..\work\node_modules\@embedded-postgres\windows-x64\native\bin').Path
}
function Import-LocalConfig {
 Get-Content .env | ForEach-Object {if($_ -match '^([A-Z_]+)=(.*)$'){[Environment]::SetEnvironmentVariable($Matches[1],$Matches[2],'Process')}}
}
function Find-MavenBinary {
 $exe=Get-Command mvn.cmd -ErrorAction SilentlyContinue
 if($exe){return $exe.Source}
 $m=Get-ChildItem "$HOME\.m2\wrapper\dists" -Recurse -Filter mvn.cmd -ErrorAction SilentlyContinue | Where-Object FullName -like '*apache-maven-3.9*' | Select-Object -First 1
 if(!$m){throw 'Install Maven 3.9+ or use Docker Compose'}
 return $m.FullName
}
function Test-LocalPort([int]$Port) {
 return [bool]([System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() | Where-Object Port -eq $Port)
}
