# MQTT Data Generator

A simple script to simulate sensor data and publish it to an MQTT broker.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. (Optional) Configure the broker:
   - Edit `publisher.js` directly, or
   - Set environment variables `BROKER_URL`, `USERNAME`, `PASSWORD`.

## Run

```bash
node publisher.js
```

## Default Configuration
- **Broker**: `mqtt://broker.hivemq.com:1883`
- **Topics**: 
  - `ashley/test/temperature`
  - `ashley/test/humidity`
  - `ashley/test/pressure`
- **Interval**: 3 seconds
