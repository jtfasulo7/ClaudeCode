# Runs film.py on one job file and waits. The Store build of Blender only starts through its launcher, which returns at once.
param([string]$Job, [int]$Limit = 20000)
$env:FILM_JOB = $Job.Replace('\', '/'); $done = "$Job.done"; Remove-Item $done -ErrorAction SilentlyContinue
$gpu = (Get-Content $Job -Raw | ConvertFrom-Json).gpu; if (-not $gpu) { $gpu = 'vulkan' }  # opengl is for scenes too heavy for Vulkan on this laptop, which loses the graphics chip and draws black
$old = @(Get-Process blender -ErrorAction SilentlyContinue).Id
& "$env:LOCALAPPDATA\Microsoft\WindowsApps\blender-launcher.exe" --background --factory-startup --gpu-backend $gpu --python "$PSScriptRoot\film.py"
$s = Get-Date; $mine = $null
while (-not (Test-Path $done)) {
  Start-Sleep -Milliseconds 500; $e = ((Get-Date) - $s).TotalSeconds
  if (-not $mine) { $mine = (Get-Process blender -ErrorAction SilentlyContinue | Where-Object { $old -notcontains $_.Id } | Select-Object -First 1).Id }
  $gone = $mine -and -not (Get-Process -Id $mine -ErrorAction SilentlyContinue)
  if (($gone -and -not (Test-Path $done)) -or ($e -gt 60 -and -not $mine) -or $e -gt $Limit) { "Blender stopped without a result after $([int]$e)s"; exit 1 }
}
Start-Sleep -Milliseconds 400; Get-Content $done
