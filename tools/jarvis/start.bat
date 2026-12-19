@echo off
cd /d "%~dp0"
rem 1 = Claude may do anything without asking (like --dangerously-skip-permissions). Set to 0 to use the safer allow-list.
set JARVIS_ALL_PERMS=1
set JARVIS_MODEL=sonnet
py -3.13 jarvis.py
pause
