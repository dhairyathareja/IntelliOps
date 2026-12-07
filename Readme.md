<!-- Windows -->
1..([Environment]::ProcessorCount) | ForEach-Object { Start-Job -ScriptBlock { while ($true) {} } }
Get-Job | Remove-Job -Force

<!-- Ubuntu -->
stress-ng --cpu 2 --cpu-load 95 --timeout 120s
pkill stress-ng