#requires -Version 7
# TunnelDesk.exe를 만든다. 원본 이름으로 빌드하려면 windows/build.ps1을 쓴다.
# 사용법: pwsh custom/scripts/build-windows.ps1 [-Tests]
[CmdletBinding()]
param([switch]$Tests)
$ErrorActionPreference = 'Stop'
$repository = Resolve-Path "$PSScriptRoot/../.."
# MSBuild는 AppData 안에 있는 헤더의 변경을 추적하지 않아 옛 코드가 섞인다. 그래서 .gitignore된 폴더에 둔다.
$source = Join-Path $repository 'dist\tunneldesk\source'
$output = Join-Path $repository 'dist\tunneldesk\output'

if (-not (Get-Command cmake -ErrorAction SilentlyContinue)) {
  $vswhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
  $visualStudio = & $vswhere -latest -products * -property installationPath
  $env:PATH = "$visualStudio\Common7\IDE\CommonExtensions\Microsoft\CMake\CMake\bin;$env:PATH"
}

# 원본 버전은 원본의 변경 기록에서 읽는다. 지정하지 않으면 2.0.0으로 표시된다.
$release = Select-String -LiteralPath "$repository/CHANGELOG.md" -Pattern '^## v(\d+\.\d+\.\d+)' | Select-Object -First 1
if (-not $release) { throw 'CHANGELOG.md에서 원본 버전을 찾지 못했습니다.' }
$upstreamVersion = $release.Matches[0].Groups[1].Value

node "$PSScriptRoot/stage-tunneldesk.mjs" $source
if ($LASTEXITCODE -ne 0) { throw '소스 복사에 실패했습니다.' }
& "$source/windows/build.ps1" -Version $upstreamVersion -Cache $output -UnitTests:$Tests -HttpTests:$Tests | Out-Host
$release = Join-Path $output 'build-x64\Release'
node "$PSScriptRoot/stage-tunneldesk.mjs" --verify "$release\TunnelDesk.exe" "$release\tunneldesk.com" "$release\TunnelDesk.Setup.exe"
if ($LASTEXITCODE -ne 0) { throw '원본 이름이 남아 있어 함께 실행할 수 없습니다.' }

if ($Tests) {
  ctest --test-dir "$output/build-x64" -C Release -j 4 --output-on-failure -E '^test_direct_network$' | Out-Host
  if ($LASTEXITCODE -ne 0) { throw 'Windows 단위 테스트에 실패했습니다.' }
  # 원본에서도 실패하는 테스트라 결과만 보여준다. custom/upstream/의 기준 결과와 비교한다.
  ctest --test-dir "$output/build-x64" -C Release --output-on-failure -R '^test_direct_network$' | Out-Host
  $global:LASTEXITCODE = 0
  Write-Output 'HTTP 테스트는 실행하지 않았습니다. custom/README.md의 명령으로 실행하세요.'
}
Write-Output "$release\TunnelDesk.exe"
