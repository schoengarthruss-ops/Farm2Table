# Builds dist\Farm2TableSetup.exe (the game plus its own copy of the browser engine) and dist\latest.json.
#   .\build-installer.ps1 -Version 1.0.0 -Notes "What changed"
# The first run downloads Electron from github.com/electron/electron into installer\cache and checks its SHA-256.
param([string]$Version = '1.0.0', [string]$Notes = '')
$ErrorActionPreference = 'Stop'
$ElectronVersion = '45.8.2'
$ElectronSha256 = '995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3'
$Repo = 'https://github.com/schoengarthruss-ops/Farm2Table'

$here = $PSScriptRoot; $root = Split-Path $here
$dist = Join-Path $here 'dist'; $work = Join-Path $here 'build'; $cache = Join-Path $here 'cache'
if (Test-Path $work) { Remove-Item $work -Recurse -Force }
New-Item -ItemType Directory -Force $dist, $work, $cache | Out-Null
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem

# 1. Electron
$ez = Join-Path $cache "electron-v$ElectronVersion-win32-x64.zip"
if (-not (Test-Path $ez)) {
  Write-Host "Downloading Electron $ElectronVersion (about 150 MB)..."
  Invoke-WebRequest "https://github.com/electron/electron/releases/download/v$ElectronVersion/electron-v$ElectronVersion-win32-x64.zip" -OutFile $ez -UseBasicParsing
}
if ((Get-FileHash $ez -Algorithm SHA256).Hash.ToLower() -ne $ElectronSha256) { Remove-Item $ez -Force; throw 'The Electron download does not match its published fingerprint, so it was deleted. Run this again.' }

# 2. Lay out the app: Electron's files, with the game in resources\app
$stage = Join-Path $work 'stage'
[IO.Compression.ZipFile]::ExtractToDirectory($ez, $stage)
Move-Item (Join-Path $stage 'electron.exe') (Join-Path $stage 'Farm2Table.exe')
Remove-Item (Join-Path $stage 'resources\default_app.asar') -Force -ErrorAction SilentlyContinue
Get-ChildItem (Join-Path $stage 'locales') -Filter *.pak | Where-Object { $_.Name -ne 'en-US.pak' } | Remove-Item -Force
$app = Join-Path $stage 'resources\app'; New-Item -ItemType Directory -Force $app | Out-Null
Copy-Item (Join-Path $root 'electron\main.js'), (Join-Path $root 'electron\preload.js') $app
Copy-Item (Join-Path $root 'game') (Join-Path $app 'game') -Recurse
Remove-Item (Join-Path $app 'game\_*') -Force -ErrorAction SilentlyContinue
@{ name = 'farm2table'; productName = 'Farm2Table'; version = $Version; main = 'main.js'; private = $true } | ConvertTo-Json | Set-Content (Join-Path $app 'package.json') -Encoding ASCII

# 3. Pack it into one setup program
$cabFile = Join-Path $work 'payload.cab'
$files = Get-ChildItem $stage -Recurse -File; $total = ($files | Measure-Object Length -Sum).Sum
$ddf = Join-Path $work 'payload.ddf'
$lines = @('.Set CompressionType=LZX', '.Set CompressionMemory=21', '.Set Cabinet=on', '.Set Compress=on', '.Set MaxDiskSize=0', '.Set UniqueFiles=off', '.Set RptFileName=nul', '.Set InfFileName=nul', '.Set CabinetNameTemplate=payload.cab', ".Set DiskDirectory1=$work")
$prefix = $stage.TrimEnd('\') + '\'
foreach ($f in $files) { $lines += ('"{0}" "{1}"' -f $f.FullName, $f.FullName.Substring($prefix.Length)) }
Set-Content $ddf $lines -Encoding ASCII
Write-Host ("Compressing {0} files ({1:N0} MB), a few minutes..." -f $files.Count, ($total / 1MB))
& makecab.exe /F $ddf | Out-Null
if ($LASTEXITCODE -ne 0 -or -not (Test-Path $cabFile)) { throw 'makecab failed to pack the files.' }
Remove-Item $stage -Recurse -Force

Set-Content (Join-Path $work 'Ver.cs') -Encoding UTF8 -Value @"
[assembly: System.Reflection.AssemblyVersion("$Version.0")]
[assembly: System.Reflection.AssemblyFileVersion("$Version.0")]
public static class Ver { public const string V = "$Version"; public const long TotalBytes = $total; }
"@
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$exe = Join-Path $dist 'Farm2TableSetup.exe'
$ico = Join-Path $root 'game\farm.ico'
& $csc /nologo /target:winexe /optimize+ "/out:$exe" "/win32icon:$ico" "/resource:$cabFile,payload.cab" "/resource:$ico,farm.ico" `
  /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll /r:System.Management.dll `
  (Join-Path $here 'Setup.cs') (Join-Path $work 'Ver.cs')
if ($LASTEXITCODE -ne 0) { throw 'The installer did not compile.' }

# latest.json is what installed copies read to learn that a newer version exists.
$manifest = [ordered]@{ version = $Version; url = "$Repo/releases/download/v$Version/Farm2TableSetup.exe"; sha256 = (Get-FileHash $exe -Algorithm SHA256).Hash.ToLower(); size = (Get-Item $exe).Length; notes = $Notes }
[IO.File]::WriteAllText((Join-Path $dist 'latest.json'), ($manifest | ConvertTo-Json), (New-Object Text.UTF8Encoding($false)))
Remove-Item $work -Recurse -Force
Write-Host ("Built version {0}: {1} ({2:N0} MB)" -f $Version, $exe, ((Get-Item $exe).Length / 1MB))
