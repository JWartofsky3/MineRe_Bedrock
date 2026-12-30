# Run once from an administrator PowerShell on the development machine.
#Requires -RunAsAdministrator
$ErrorActionPreference = 'Stop'
$exe = (Resolve-Path -LiteralPath "$PSScriptRoot\..\..\..\..\bedrock_server\agent-test\bedrock_server.exe").Path
$sig = Get-AuthenticodeSignature -FilePath $exe
if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notlike 'CN=Microsoft Corporation,*') {
    throw 'Expected a Microsoft-signed Bedrock server.'
}
$base = 'MineRe-Bedrock-Agent'
foreach ($profile in 'Public','Private') {
    $name = "$base-$profile"
    $params = @{ Name=$name; DisplayName="MineRe Bedrock tests ($profile)"; Direction='Inbound'; Program=$exe; Profile=$profile; Enabled='True' }
    if ($profile -eq 'Private') {
        $params.Action = 'Allow'
        $params.RemoteAddress = 'LocalSubnet'
    } else {
        $params.Action = 'Block'
    }
    if (Get-NetFirewallRule -Name $name -ErrorAction SilentlyContinue) {
        Set-NetFirewallRule -Name $name -Program $exe -Profile $profile -Action $params.Action -Enabled True -Direction Inbound -RemoteAddress $(if ($profile -eq 'Private') { 'LocalSubnet' } else { 'Any' })
    } else {
        New-NetFirewallRule @params | Out-Null
    }
}
$tempPath = [regex]::Escape([IO.Path]::GetTempPath().TrimEnd('\'))
$pattern = '^' + $tempPath + '\\(nestcheck_\d+|zordcheck_\d+|lizordcheck_\d+|goblin-test-[\w-]+|minere-deep-freeze-[\w-]+|whip-[\w-]+)\\bedrock_server\.exe$'
$running = @(Get-Process -Name bedrock_server -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Path)
Get-NetFirewallApplicationFilter -PolicyStore PersistentStore | Where-Object {
    $_.Program -match $pattern -and $_.Program -notin $running
} | Get-NetFirewallRule | Where-Object {
    $_.Direction -eq 'Inbound' -and $_.Action -eq 'Allow' -and $_.DisplayName -in 'Minecraft','bedrock_server.exe'
} | Remove-NetFirewallRule
