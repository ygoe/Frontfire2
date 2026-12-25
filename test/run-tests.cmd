<# :
@echo off & setlocal & set __args=%* & set "__file=%~f0" & %SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe -NoProfile -Command Invoke-Expression ('. { ' + (Get-Content -LiteralPath ""%~f0"" -Raw) + ' }' + $env:__args)
@exit /b %ERRORLEVEL%
#> param([string]$Browser, [switch]$Min, [switch]$SingleFile)
# Runs all test pages of this directory in a headless browser and reports the results.
# The exit code is 0 if all tests have passed.
#
# The pages are loaded from a local web server in this script and send their results back to it.
#
# -Browser: The browser to use: edge, chrome, firefox, or all for every installed one of them.
#   The default is the first installed browser in this order.
# -Min: Tests the minified files instead of the source files.
# -SingleFile: Tests the bundles that include all dependencies. Can be combined with -Min.

$pageTimeoutMs = 60000

$testDir = Split-Path -Parent $env:__file
$rootDir = Split-Path -Parent $testDir

$programDirs = $env:ProgramFiles, ${env:ProgramFiles(x86)}, $env:LOCALAPPDATA
$browserFiles = [ordered]@{
	edge = "Microsoft\Edge\Application\msedge.exe"
	chrome = "Google\Chrome\Application\chrome.exe"
	firefox = "Mozilla Firefox\firefox.exe"
}
$contentTypes = @{
	".css" = "text/css; charset=utf-8"
	".html" = "text/html; charset=utf-8"
	".js" = "text/javascript; charset=utf-8"
	".json" = "application/json"
	".svg" = "image/svg+xml"
}

# Returns the path of a browser, or nothing if it is not installed.
function Get-BrowserPath($name) {
	$programDirs | Where-Object { $_ } | ForEach-Object { Join-Path $_ $browserFiles[$name] } |
		Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
}

# Starts a web server on a free port that is only accessible from this computer.
function Start-Listener {
	for ($i = 0; $i -lt 20; $i++) {
		$listener = New-Object System.Net.HttpListener
		# Other names than localhost, even 127.0.0.1, may require administrator privileges
		$listener.Prefixes.Add("http://localhost:$(Get-Random -Minimum 49152 -Maximum 65535)/")
		try {
			$listener.Start()
			return $listener
		}
		catch {
			$lastError = $_
		}
	}
	throw $lastError
}

# Starts a headless browser with a new profile, which keeps it from handing over to an instance
# that is already running.
function Start-Browser($name, $path, $url, $profileDir) {
	New-Item -ItemType Directory -Path $profileDir | Out-Null
	if ($name -eq "firefox") {
		# Prevent additional pages and network requests on the first start
		Set-Content -LiteralPath "$profileDir\user.js" -Encoding ASCII -Value @(
			'user_pref("browser.aboutwelcome.enabled", false);'
			'user_pref("browser.shell.checkDefaultBrowser", false);'
			'user_pref("datareporting.policy.dataSubmissionEnabled", false);'
		)
		$arguments = "-headless -no-remote -profile `"$profileDir`" `"$url`""
	}
	else {
		$arguments = "--headless --disable-gpu --no-first-run --user-data-dir=`"$profileDir`" `"$url`""
	}
	# Keep the log messages of the browser out of the console
	Start-Process -FilePath $path -ArgumentList $arguments -RedirectStandardOutput "$profileDir.out" `
		-RedirectStandardError "$profileDir.err"
}

# Ends all browser processes that use the profile and deletes it.
function Stop-Browser($profileDir) {
	# The started process may already have ended after starting the actual browser process
	$profileName = Split-Path -Leaf $profileDir
	Get-CimInstance Win32_Process -Filter "CommandLine LIKE '%$profileName%'" |
		ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }

	# The files remain locked for a moment
	for ($i = 0; $i -lt 25 -and (Test-Path "$profileDir*"); $i++) {
		Start-Sleep -Milliseconds 200
		Remove-Item -Path "$profileDir*" -Recurse -Force -ErrorAction SilentlyContinue
	}
}

# Answers a request with a file from the repository.
function Send-File($context) {
	$response = $context.Response
	try {
		$path = [IO.Path]::GetFullPath((Join-Path $rootDir $context.Request.Url.LocalPath))
		if ($path.StartsWith("$rootDir\") -and (Test-Path -LiteralPath $path -PathType Leaf)) {
			$contentType = $contentTypes[[IO.Path]::GetExtension($path)]
			if ($contentType) { $response.ContentType = $contentType }
			$response.Headers.Add("Cache-Control", "no-store")
			$bytes = [IO.File]::ReadAllBytes($path)
			$response.OutputStream.Write($bytes, 0, $bytes.Length)
		}
		else {
			$response.StatusCode = 404
		}
		$response.Close()
	}
	catch {
		# The browser has closed the connection
		$response.Abort()
	}
}

# Serves files until the test page has sent its result. Returns nothing if it takes too long.
function Wait-Result($listener, $reportId) {
	$watch = [Diagnostics.Stopwatch]::StartNew()
	while ($true) {
		# A request that was not awaited to its end is continued for the next page
		if (!$script:contextTask) { $script:contextTask = $listener.GetContextAsync() }
		$remainingMs = [Math]::Max(0, $pageTimeoutMs - $watch.ElapsedMilliseconds)
		if (!$script:contextTask.Wait([int]$remainingMs)) { return }
		$context = $script:contextTask.Result
		$script:contextTask = $null

		if ($context.Request.HttpMethod -eq "POST" -and
			$context.Request.Url.LocalPath -eq "/test-result/$reportId") {
			$reader = New-Object IO.StreamReader($context.Request.InputStream, [Text.Encoding]::UTF8)
			$json = $reader.ReadToEnd()
			$context.Response.Close()
			return ConvertFrom-Json $json
		}
		Send-File $context
	}
}

# Runs a test page and writes its results. Returns whether all tests have passed.
function Test-Page($listener, $browserName, $browserPath, $page) {
	$reportId = [Guid]::NewGuid().ToString()
	$url = "$($listener.Prefixes)test/$($page.Name)?report=$reportId"
	if ($Min) { $url += "&min" }
	if ($SingleFile) { $url += "&singlefile" }
	$profileDir = Join-Path $env:TEMP "frontfire-tests-$reportId"
	try {
		Start-Browser $browserName $browserPath $url $profileDir
		$result = Wait-Result $listener $reportId
	}
	finally {
		Stop-Browser $profileDir
	}

	$title = "$browserName, $($page.BaseName)"
	if (!$result) {
		Write-Host "${title}: no result" -ForegroundColor Red
		return $false
	}
	$color = if ($result.isPassed) { "Green" } else { "Red" }
	Write-Host "${title}: $($result.summary)" -ForegroundColor $color
	foreach ($message in $result.errors) {
		Write-Host "  $message"
	}
	return $result.isPassed
}

# A ValidateSet attribute would print the entire script and return the exit code 0
if ($args -or ($Browser -and $Browser -ne "all" -and !$browserFiles.Contains($Browser))) {
	Write-Host "Usage: run-tests.cmd [-Browser edge|chrome|firefox|all] [-Min] [-SingleFile]" -ForegroundColor Red
	exit 1
}

$installedNames = @($browserFiles.Keys | Where-Object { Get-BrowserPath $_ })
$browserNames =
	if ($Browser -eq "all") { $installedNames }
	elseif ($Browser) { @($Browser) | Where-Object { $installedNames -contains $_ } }
	else { $installedNames | Select-Object -First 1 }
if (!$browserNames) {
	$missingNames = if ($Browser -and $Browser -ne "all") { $Browser } else { $browserFiles.Keys -join ", " }
	Write-Host "Browser not found: $missingNames" -ForegroundColor Red
	exit 1
}

$isPassed = $true
$listener = Start-Listener
try {
	foreach ($browserName in $browserNames) {
		$browserPath = Get-BrowserPath $browserName
		foreach ($page in Get-ChildItem -LiteralPath $testDir -Filter "*-tests.html") {
			if (!(Test-Page $listener $browserName $browserPath $page)) { $isPassed = $false }
		}
	}
}
finally {
	$listener.Close()
}
if (!$isPassed) { exit 1 }
