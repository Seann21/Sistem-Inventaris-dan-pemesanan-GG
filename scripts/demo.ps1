param([switch]$Build)
$ErrorActionPreference='Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
. "$PSScriptRoot\mysql-local.ps1"
if ($Build -or !(Test-Path target/gudang-1.0.0.jar)) {
    npm.cmd --prefix frontend ci
    if ($LASTEXITCODE) { throw 'Instalasi React gagal' }
    npm.cmd --prefix frontend run build
    if ($LASTEXITCODE) { throw 'Build React gagal' }
    .\mvnw.cmd -q package
    if ($LASTEXITCODE) { throw 'Build Java gagal' }
}
java -jar target/gudang-1.0.0.jar
