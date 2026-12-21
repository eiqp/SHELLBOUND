@echo off
set "url=%~dp0SHELLBOUND.html"
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
 start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="file:///%url:\=/%"
) else (
 start "" "%url%"
)

