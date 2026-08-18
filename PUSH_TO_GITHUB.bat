@echo off
title Push UltraX Pro to GitHub
color 0a
echo =========================================================
echo    Pushing UltraX Pro to GitHub (urban-extention)
echo =========================================================
echo.
git push -u origin main
echo.
if %ERRORLEVEL% EQU 0 (
    echo =====================================================
    echo  [SUCCESS] Code pushed to GitHub successfully!
    echo =====================================================
) else (
    echo [NOTE] If prompted, please complete your GitHub login in the browser window.
)
echo.
pause
