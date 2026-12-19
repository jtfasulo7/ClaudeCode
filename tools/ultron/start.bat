@echo off
cd /d "%~dp0"
rem 1 = Claude may do anything without asking (like --dangerously-skip-permissions). Set to 0 to use the safer allow-list.
set ULTRON_ALL_PERMS=1
set ULTRON_MODEL=sonnet
py -3.13 ultron.py
pause
