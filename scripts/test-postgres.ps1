$ErrorActionPreference = 'Stop'
$testRoot = Join-Path ([IO.Path]::GetTempPath()) ('bookme-pg-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $testRoot | Out-Null
$pgData = Join-Path $testRoot 'data'
$pwFile = Join-Path $testRoot 'password'
$testPassword = [guid]::NewGuid().ToString('N')
[IO.File]::WriteAllText($pwFile, $testPassword)
$started = $false
try {
  & initdb -D $pgData -U bookme_test --auth=scram-sha-256 --pwfile=$pwFile --encoding=UTF8 --locale=C > (Join-Path $testRoot 'init.log') 2>&1
  if ($LASTEXITCODE -ne 0) { throw 'Isolated PostgreSQL initialization failed; inspect temporary init.log' }
  & pg_ctl -D $pgData -l (Join-Path $testRoot 'server.log') -o '-h 127.0.0.1 -p 55432' -w start
  if ($LASTEXITCODE -ne 0) { throw 'Isolated PostgreSQL startup failed' }
  $started = $true
  $env:BOOKME_TEST_DATABASE_URL = "postgresql://bookme_test:${testPassword}@127.0.0.1:55432/postgres"
  & node backend/tests/postgres-booking.test.js
  $testExit = $LASTEXITCODE
} finally {
  if ($started) { & pg_ctl -D $pgData -m fast -w stop }
  Remove-Item Env:BOOKME_TEST_DATABASE_URL -ErrorAction SilentlyContinue
  Remove-Item -LiteralPath $pwFile -ErrorAction SilentlyContinue
  # Keep the stopped disposable cluster for failure diagnosis; never delete other clusters.
  Write-Output "Stopped test cluster: $testRoot"
}
exit $testExit
