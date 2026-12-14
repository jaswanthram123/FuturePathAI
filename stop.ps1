. "$PSScriptRoot\scripts\common.ps1"
foreach($name in 'web','api','engine'){
 if(Test-Path ".local/$name.pid"){
 $id,$started=(Get-Content ".local/$name.pid") -split ','
 $proc=Get-Process -Id $id -ErrorAction SilentlyContinue
 if($proc -and ($proc.StartTime.Ticks -eq [long]$started)){Stop-Process -InputObject $proc; $proc.WaitForExit(5000) | Out-Null}
 }
}
if(Test-Path .local/pg/postmaster.pid){& "$pg\pg_ctl.exe" -D .local/pg stop -m fast}

