$ErrorActionPreference='Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
$bin='C:\laragon\bin\mysql\mysql-8.0.30-winx64\bin'
$dir=Join-Path $PWD '.local'
New-Item -ItemType Directory -Force $dir | Out-Null
if (!(Test-Path .local/db)) {
    $root=[guid]::NewGuid().ToString('N')
    $pass=[guid]::NewGuid().ToString('N')
    Set-Content .local/password $pass
    Set-Content .local/admin $root
    @"
ALTER USER 'root'@'localhost' IDENTIFIED BY '$root';
CREATE DATABASE gudang_uas CHARACTER SET utf8mb4;
CREATE DATABASE gudang_test CHARACTER SET utf8mb4;
CREATE USER 'gudang'@'localhost' IDENTIFIED BY '$pass';
GRANT ALL ON gudang_uas.* TO 'gudang'@'localhost';
GRANT ALL ON gudang_test.* TO 'gudang'@'localhost';
"@ | Set-Content -Encoding ascii .local/init.sql
    & "$bin\mysqld.exe" --no-defaults --initialize-insecure "--datadir=$dir\db"
    if ($LASTEXITCODE) { throw 'Inisialisasi MySQL gagal' }
}
$env:DB_PASSWORD=Get-Content .local/password
$env:DB_URL='jdbc:mysql://127.0.0.1:33316/gudang_uas'
if (!(Get-NetTCPConnection -State Listen -LocalPort 33316 -ErrorAction SilentlyContinue)) {
    $options='--no-defaults --mysqlx=OFF --bind-address=127.0.0.1 --port=33316 --datadir="'+$dir+'\db"'
    if (Test-Path .local/init.sql) { $options+=' --init-file="'+$dir+'\init.sql"' }
    Start-Process "$bin\mysqld.exe" -ArgumentList $options -WindowStyle Hidden
}
$env:MYSQL_PWD=$env:DB_PASSWORD
try {
    for ($i=0; $i -lt 30; $i++) {
        Start-Sleep 1
        & "$bin\mysql.exe" --no-defaults '--host=127.0.0.1' '--port=33316' '--user=gudang' -e 'SELECT DATABASE()' gudang_uas 2>$null
        if (!$LASTEXITCODE) {
            if (Test-Path .local/init.sql) { Remove-Item -LiteralPath .local/init.sql }
            return
        }
    }
    throw 'MySQL belum siap'
} finally { Remove-Item Env:MYSQL_PWD }
