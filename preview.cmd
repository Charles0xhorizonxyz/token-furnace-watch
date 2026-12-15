@echo off
rem Double-click to preview the work in progress at http://localhost:8080/ (branch dev). Close this window to stop.
rem Nothing is published: tokenfurnace.org changes only when a publish is pushed to main.
cd /d "%~dp0"
set NODE=node
where node >nul 2>nul || set NODE="%ProgramFiles%\nodejs\node.exe"
for /f %%b in ('git branch --show-current 2^>nul') do echo Previewing branch: %%b
start "" /min cmd /c "timeout /t 2 >nul & start http://localhost:8080/"
%NODE% tools\serve.js 8080
pause
