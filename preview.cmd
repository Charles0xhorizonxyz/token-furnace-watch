@echo off
rem Double-click to preview the site locally at http://localhost:8080/ before anything is pushed.
cd /d "%~dp0"
set NODE=node
where node >nul 2>nul || set NODE="%ProgramFiles%\nodejs\node.exe"
start "" http://localhost:8080/
%NODE% tools\serve.js 8080
