[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$OutputRoot,
    [Parameter(Mandatory)][string]$KeyStore,
    [string]$KeyAlias = 'irobot',
    [string]$PasswordFile,
    [string]$BundleTool,
    [string]$Sdk = $env:ANDROID_HOME,
    [string]$Java = $env:JAVA_HOME
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
function Invoke-AndroidTool([string]$Program, [string[]]$Arguments) {
    & $Program @Arguments
    if ($LASTEXITCODE) { throw "$Program exited with $LASTEXITCODE" }
}
$src = $PSScriptRoot
$site = Join-Path (Split-Path -Parent $src) 'site'
$version = (Get-Content (Join-Path $site 'site-version.json') -Raw | ConvertFrom-Json).version
$code = [int](Get-Content (Join-Path $src 'version-code') -Raw)
if ($code -lt 1 -or $version -notmatch '^\d+\.\d+\.\d+$') { throw 'Invalid version' }
$platform = Join-Path $Sdk 'platforms/android-36/android.jar'
$tools = Join-Path $Sdk 'build-tools/36.0.0'
if (!(Test-Path -LiteralPath $KeyStore -PathType Leaf)) { throw 'Signing key not found' }
if (!(Test-Path -LiteralPath $platform) -or !(Test-Path -LiteralPath $tools)) { throw 'Android SDK 36 required' }
if ($BundleTool -and !(Test-Path -LiteralPath $BundleTool -PathType Leaf)) { throw 'bundletool JAR not found' }
$bin = Join-Path $Java 'bin'
$env:JAVA_HOME = $Java
$work = Join-Path ([IO.Path]::GetFullPath($OutputRoot)) ("$version-$code-" + [guid]::NewGuid().ToString('N').Substring(0,8))
$classes = Join-Path $work 'classes'
$null = New-Item -ItemType Directory -Path $classes -Force
$assets = Join-Path $work 'assets'
$res = Join-Path $work 'res.zip'
$jar = Join-Path $work 'app.jar'
$base = Join-Path $work 'base.apk'
$aligned = Join-Path $work 'aligned.apk'
$apk = Join-Path $work "irobot-$version-$code.apk"
Invoke-AndroidTool 'node' @("$src/stage.mjs", $assets)
Invoke-AndroidTool "$tools/aapt2.exe" @('compile','--dir',"$src/res",'-o',$res)
$link = @('-I',$platform,'--manifest',"$src/AndroidManifest.xml",'--version-code',$code,'--version-name',$version)
Invoke-AndroidTool "$tools/aapt2.exe" (@('link','-o',$base,'--java',$work) + $link + @($res))
$files = @(Get-ChildItem "$src/src/*.java" -File | Select-Object -ExpandProperty FullName)
Invoke-AndroidTool "$bin/javac.exe" (@('--release','17','-encoding','UTF-8','-classpath',$platform,'-d',$classes,"$work/ru/sknt/irobot/R.java") + $files)
$checks = Join-Path $work 'checks'
Invoke-AndroidTool "$bin/javac.exe" @('--release','17','-encoding','UTF-8','-classpath',$classes,'-d',$checks,"$src/tests/Routes.java")
Invoke-AndroidTool "$bin/jar.exe" @('--create','--file',$jar,'-C',$classes,'.')
Invoke-AndroidTool "$bin/java.exe" @('-cp',"$tools/lib/d8.jar",'com.android.tools.r8.D8','--release','--lib',$platform,'--min-api','26','--output',$work,$jar)
# AAPT2 on Windows can put backslashes in nested asset names. AssetManager only resolves '/'.
function Add-AndroidFiles([string]$Package, [bool]$Module) {
    $zip = [IO.Compression.ZipFile]::Open($Package, [IO.Compression.ZipArchiveMode]::Update)
    try {
        $entries = @(Get-Item -LiteralPath "$work/classes.dex") + @(Get-ChildItem -LiteralPath $assets -File -Recurse)
        foreach ($file in $entries) {
            $name = [IO.Path]::GetRelativePath($work, $file.FullName).Replace('\','/')
            if ($Module -and $name -eq 'classes.dex') { $name = 'dex/classes.dex' }
            $level = if ($file.Extension -in '.bin','.mp3','.wav','.webp','.woff2','.dex') { 'NoCompression' } else { 'Optimal' }
            $null = [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $file.FullName, $name, $level)
        }
    } finally { $zip.Dispose() }
}
Add-AndroidFiles $base $false
if ($BundleTool) {
    $module = Join-Path $work 'base.zip'
    $proto = Join-Path $work 'proto.apk'
    $bundle = Join-Path $work "irobot-$version-$code.aab"
    $config = Join-Path $work 'BundleConfig.json'
    Invoke-AndroidTool "$tools/aapt2.exe" (@('link','--proto-format','-o',$proto) + $link + @($res))
    $source = [IO.Compression.ZipFile]::OpenRead($proto)
    $target = [IO.Compression.ZipFile]::Open($module, [IO.Compression.ZipArchiveMode]::Create)
    try {
        foreach ($entry in $source.Entries) {
            $name = $entry.FullName.Replace('\','/')
            if ($name -eq 'AndroidManifest.xml') { $name = 'manifest/AndroidManifest.xml' }
            $inputStream = $entry.Open()
            $outputStream = $target.CreateEntry($name).Open()
            try { $inputStream.CopyTo($outputStream) }
            finally { $inputStream.Dispose(); $outputStream.Dispose() }
        }
    } finally { $target.Dispose(); $source.Dispose() }
    Add-AndroidFiles $module $true
    # Keep every locale on-device. Switching languages must work offline.
    [IO.File]::WriteAllText($config,'{"optimizations":{"splitsConfig":{"splitDimension":[{"value":"LANGUAGE","negate":true}]}}}')
    Invoke-AndroidTool "$bin/java.exe" @('-jar',$BundleTool,'build-bundle',"--modules=$module","--config=$config","--output=$bundle")
}
Invoke-AndroidTool "$tools/zipalign.exe" @('-P','16','4',$base,$aligned)
$signer = "$tools/lib/apksigner.jar"
try {
    if ($PasswordFile) {
        $protected = ConvertTo-SecureString (Get-Content -LiteralPath $PasswordFile -Raw).Trim()
        $env:IROBOT_STOREPASS = ([pscredential]::new('local',$protected)).GetNetworkCredential().Password
    }
    if (!$env:IROBOT_STOREPASS) { throw 'Provide -PasswordFile (Windows DPAPI) or IROBOT_STOREPASS' }
    Invoke-AndroidTool "$bin/java.exe" @('-jar',$signer,'sign','--ks',$KeyStore,'--ks-key-alias',$KeyAlias,
        '--ks-pass','env:IROBOT_STOREPASS','--v4-signing-enabled','false','--out',$apk,$aligned)
    if ($BundleTool) {
        Invoke-AndroidTool "$bin/jarsigner.exe" @('-keystore',$KeyStore,'-storepass:env','IROBOT_STOREPASS',$bundle,$KeyAlias)
    }
} finally {
    if ($PasswordFile) { $env:IROBOT_STOREPASS = $null }
}
Invoke-AndroidTool "$tools/zipalign.exe" @('-c','-P','16','4',$apk)
Invoke-AndroidTool "$bin/java.exe" @('-jar',$signer,'verify','--verbose','--print-certs',$apk)
$check = @('-classpath',($classes + [IO.Path]::PathSeparator + $checks),'ru.sknt.irobot.Routes',$assets)
Invoke-AndroidTool "$bin/java.exe" ($check + @($apk))
Get-Item -LiteralPath $apk | Select-Object FullName,Length
if ($BundleTool) {
    Invoke-AndroidTool "$bin/jarsigner.exe" @('-verify',$bundle)
    Invoke-AndroidTool "$bin/java.exe" @('-jar',$BundleTool,'validate',"--bundle=$bundle")
    Invoke-AndroidTool "$bin/java.exe" ($check + @($bundle))
    Get-Item -LiteralPath $bundle | Select-Object FullName,Length
}
