@echo off
title MT5 Trade Connector
echo.
echo 🔌 MT5 Trade Connector
echo =====================
echo.
echo This will open a visual interface to connect your MT5 account
echo to your trading journal web application.
echo.
echo Make sure:
echo ✅ MT5 is running and logged in to your account
echo ✅ Your web app is running (check localhost:3002)
echo.
echo Press any key to continue...
pause >nul

echo.
echo 📦 Installing required packages...
python -m pip install MetaTrader5 requests --quiet

echo.
echo 🚀 Starting MT5 Connector Interface...
python scripts/mt5_connector.py

echo.
echo Press any key to exit...
pause >nul
