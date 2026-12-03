@echo off
rem Runs the docket-ship binary this plugin pins to its own version (D-0018):
rem the copy the plugin's hook downloaded and verified into the cache, else a
rem docket-ship.exe on PATH whose --version matches. Exits 4 when neither is
rem there, so skills can say the binary is not ready.
setlocal

set "version="
for /f "tokens=2 delims=:, " %%v in ('findstr /c:"\"version\"" "%~dp0..\.claude-plugin\plugin.json"') do (
  if not defined version set "version=%%~v"
)
if not defined version goto missing

set "cached=%LOCALAPPDATA%\docket-ship\%version%\docket-ship.exe"
if not defined LOCALAPPDATA goto probe
if not exist "%cached%" goto probe
"%cached%" %*
exit /b %errorlevel%

:probe
set "found="
for /f "delims=" %%p in ('where docket-ship.exe 2^>nul') do (
  if not defined found for /f "delims=" %%o in ('"%%p" --version 2^>nul') do (
    if "%%o"=="docket-ship %version%" set "found=%%p"
  )
)
if not defined found goto missing
"%found%" %*
exit /b %errorlevel%

:missing
>&2 echo docket-ship: the docket-ship %version% binary is not ready yet. The plugin downloads it when Claude Code starts; to install it yourself, run: cargo install docket-ship --version %version%
exit /b 4
