#requires -Version 7
# 설치 파일로 설치하고 제거해 본다. 이 컴퓨터에 실제로 설치하므로 GitHub Actions의 빈 Windows에서만 실행한다.
# 사용법: pwsh custom/scripts/test-installer.ps1 <설치 파일>
[CmdletBinding()]
param([Parameter(Mandatory)][string]$Setup)
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true') { throw '사용 중인 앱을 지울 수 있어 GitHub Actions에서만 실행합니다.' }

$version = (Get-Content -Raw "$PSScriptRoot/../version.json" | ConvertFrom-Json).version
$installDir = "$env:ProgramFiles\TunnelDesk"
$uninstallKey = 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\TunnelDesk'
$shortcut = "$env:ProgramData\Microsoft\Windows\Start Menu\Programs\TunnelDesk.lnk"
$timeoutMs = 180000

function Assert-That([bool]$Condition, [string]$Message) {
  if (-not $Condition) {
    $left = (Get-ChildItem -Recurse -Name $installDir -ErrorAction SilentlyContinue) -join ', '
    # 로그인하지 않아도 보이는 곳은 주석(annotation)뿐이다.
    Write-Host "::error title=설치 시험 실패::$Message (설치 폴더에 있는 파일: $left)"
    throw "실패: $Message"
  }
  Write-Host "통과: $Message"
}

function Invoke-Program([string]$Path, [string[]]$Arguments) {
  $process = Start-Process -FilePath $Path -ArgumentList $Arguments -PassThru
  $null = $process.Handle # 핸들을 잡아 두지 않으면 끝난 뒤 종료 코드를 읽지 못한다.
  if (-not $process.WaitForExit($timeoutMs)) { throw "시간 초과: $Path" }
  $process.ExitCode
}

function Test-Eventually([scriptblock]$Condition) {
  foreach ($attempt in 1..30) {
    if (& $Condition) { return $true }
    Start-Sleep -Seconds 1
  }
  $false
}

Assert-That (-not (Test-Path $installDir)) '설치 전에는 폴더가 없다'

$exitCode = Invoke-Program $Setup @('/VERYSILENT', '--remote-unlock')
Assert-That ($exitCode -eq 0) "설치가 끝난다(종료 코드 $exitCode)"
$entry = Get-ItemProperty $uninstallKey
Assert-That ($entry.DisplayName -eq 'TunnelDesk') '앱 목록에 TunnelDesk로 나온다'
Assert-That ($entry.DisplayVersion -eq $version) "앱 목록의 버전이 $version 이다($($entry.DisplayVersion))"
foreach ($file in 'TunnelDesk.exe', 'tunneldesk.com', 'LICENSE', 'Web\index.html', 'Web\i18n\ko.json') {
  Assert-That (Test-Path "$installDir\$file") "$file 이 설치된다"
}
Assert-That (Test-Path $shortcut) '시작 메뉴에 나온다'
Assert-That ($null -ne (Get-Service TunnelDesk -ErrorAction SilentlyContinue)) '로그인 전 접속용 서비스가 등록된다'
Start-Sleep -Seconds 5 # 시작 직후에 죽는 경우를 잡는다.
Assert-That ((Get-Service TunnelDesk).Status -eq 'Running') '서비스가 계속 실행된다'
Assert-That (@(Get-NetFirewallRule -DisplayName 'TunnelDesk*' -ErrorAction SilentlyContinue).Count -gt 0) '방화벽 규칙이 등록된다'
$traces = @('HKLM:\Software\TailRemote', "$env:ProgramFiles\TailRemote") | Where-Object { Test-Path $_ }
Assert-That (-not $traces -and -not (Get-Service TailRemote -ErrorAction SilentlyContinue)) '원본 이름으로 등록된 것이 없다'

$exitCode = Invoke-Program "$installDir\TunnelDesk.exe" @('--setup', '--uninstall', '/VERYSILENT')
Assert-That ($exitCode -eq 0) "제거가 끝난다(종료 코드 $exitCode)"
Assert-That (-not (Test-Path $uninstallKey)) '앱 목록에서 사라진다'
Assert-That (-not (Test-Path $shortcut)) '시작 메뉴에서 사라진다'
Assert-That (Test-Eventually { -not (Get-Service TunnelDesk -ErrorAction SilentlyContinue) }) '서비스가 사라진다'
Assert-That (@(Get-NetFirewallRule -DisplayName 'TunnelDesk*' -ErrorAction SilentlyContinue).Count -eq 0) '방화벽 규칙이 사라진다'
Assert-That (Test-Eventually { -not (Test-Path $installDir) }) '설치 폴더가 사라진다'
$pending = (Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager').PendingFileRenameOperations
Assert-That (-not ($pending -match 'TunnelDesk')) '재부팅할 때 지울 예약이 남지 않는다'
