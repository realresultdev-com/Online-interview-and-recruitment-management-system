param(
  [string]$OutFile = "dist/OIRMS-OneClick-Package.zip"
)

$ErrorActionPreference = "Stop"
$RootDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$OutPath = if ([System.IO.Path]::IsPathRooted($OutFile)) { $OutFile } else { Join-Path $RootDir $OutFile }
$OutDir = Split-Path -Parent $OutPath

if (-not (Test-Path $OutDir)) { New-Item -ItemType Directory -Path $OutDir | Out-Null }
if (Test-Path $OutPath) { Remove-Item $OutPath -Force }

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$ExcludeDirs = @(
  "node_modules", ".git", ".runtime", "dist", "logs", "coverage", ".vscode", ".idea"
)

$ExcludeFiles = @(
  ".env", ".oirms_initialized"
)

$zip = [System.IO.Compression.ZipFile]::Open($OutPath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
  $allFiles = Get-ChildItem -Path $RootDir -Recurse -File -Force
  $count = 0

  foreach ($file in $allFiles) {
    $relPath = $file.FullName.Substring($RootDir.Length + 1)
    $parts = $relPath -split '[\\/]'

    $skip = $false
    foreach ($part in $parts[0..([Math]::Max(0, $parts.Length - 2))]) {
      if ($ExcludeDirs -contains $part) { $skip = $true; break }
    }
    if ($skip) { continue }

    if ($ExcludeFiles -contains $file.Name) { continue }
    if ($file.Extension -eq ".sqlite" -or $file.Extension -eq ".log") { continue }
    if ($relPath -match '^(server[\\/])?uploads[\\/](resumes|logos|offers)[\\/].+' -and $file.Name -ne ".gitkeep") { continue }

    $entryName = ($relPath -replace '\\', '/')
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $file.FullName, $entryName, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
    $count++
  }

  Write-Output "Created ZIP package: $OutPath ($count files, node_modules excluded)"
} finally {
  $zip.Dispose()
}
