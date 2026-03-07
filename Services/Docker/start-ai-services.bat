@echo off
title Starting AI Services

echo Checking Docker...

docker info >nul 2>&1
IF %ERRORLEVEL% NEQ 0 (
    echo Docker is not running. Launching Docker Desktop...
    start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"

    echo Waiting for Docker to start...
    :waitloop
    timeout /t 5 >nul
    docker info >nul 2>&1
    IF %ERRORLEVEL% NEQ 0 goto waitloop
)

echo Starting Redis container...
docker start redis >nul 2>&1

echo Starting ChromaDB container...
docker start chromadb >nul 2>&1

echo Starting TimeScaleDB container...
docker start timescaledb >nul 2>&1

echo Done! Services are running.
timeout /t 2 >nul
exit
