1..([Environment]::ProcessorCount) | ForEach-Object { Start-Job -ScriptBlock { while ($true) {} } }


Get-Job | Remove-Job -Force