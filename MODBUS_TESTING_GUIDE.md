# Modbus Connection Testing Guide

## Prerequisites
✅ Backend running on port 3000
✅ Frontend running on port 5173
✅ Modbus TCP simulator or device available

## Option 1: Using Modbus Simulator (Recommended for Testing)

### Install Modbus Simulator
1. **Download ModRSsim2** (Free Modbus simulator)
   - URL: https://sourceforge.net/projects/modrssim2/
   - Or use **diagslave** (command-line): https://www.modbusdriver.com/diagslave.html

2. **Start ModRSsim2:**
   - Run the application
   - Default settings:
     - Protocol: Modbus TCP
     - Port: 502
     - IP: 127.0.0.1 (localhost)
   - Click "Start Server"

### Configure Registers in Simulator
Set some test values:
- Address 0: 25.5 (temperature)
- Address 1: 60.0 (humidity)
- Address 2: 1013.0 (pressure)

## Option 2: Using diagslave (Command Line)

```bash
# Windows
diagslave.exe -m tcp -p 502

# Linux/Mac
./diagslave -m tcp -p 502
```

## Step 1: Connect via Ashley UI

1. **Navigate to Connect Modbus page**
   - Click "Connect Modbus" in sidebar
   - Or go to: http://localhost:5173/connect-modbus

2. **Click "New Connection"**

3. **Fill in connection details:**
   ```
   Host/IP: 127.0.0.1 (or localhost)
   Port: 502
   Unit ID: 1
   ```

4. **Add Registers:**
   Click "+ Add Register" for each:
   
   **Register 1:**
   - Tag name: temperature
   - Address: 0
   - Type: Holding
   - Quantity: 1
   
   **Register 2:**
   - Tag name: humidity
   - Address: 1
   - Type: Holding
   - Quantity: 1
   
   **Register 3:**
   - Tag name: pressure
   - Address: 2
   - Type: Holding
   - Quantity: 1

5. **Click "Connect"**
   - Should see: "✅ Modbus connection successful!"
   - Connection appears in "Active Connections"

## Step 2: Verify Modbus Data Flow

### Check Backend Logs
Look for these messages:
```
[ModbusManager] Initializing...
[ModbusManager] Starting connection: localhost:502
[ModbusManager] Connected to Modbus server
[ModbusManager] Polling registers for connection <id>
[ModbusManager] Read holding register 0: 25.5
[Redis] Published modbus tag: temperature = 25.5
```

### Check Redis Data
```bash
redis-cli
> HGETALL tags
# Should show: temperature, humidity, pressure with values
```

## Step 3: Test in Chart Generation

1. **Go to Chart Generation page**
2. **Refresh the page** (to load new tags)
3. **Check "Default Tags" section**
   - Should see: temperature, humidity, pressure
4. **Select a tag**
5. **Ask AI:** "create a label"
6. **Verify:** Live values from Modbus are displayed

## Step 4: Create Charts with Modbus Data

**Test 1: Value Viewer**
```
Select: temperature, humidity
Ask: "show me the current values"
Result: Value viewer with live Modbus data
```

**Test 2: Line Chart**
```
Select: temperature
Ask: "create a line chart"
Result: Live updating line chart
```

**Test 3: Alert**
```
Select: temperature
Ask: "alert me when temperature > 30"
Result: Alert created, will trigger when condition is met
```

## Troubleshooting

### Issue: "Connection failed"
**Possible causes:**
1. Modbus simulator not running
2. Port 502 already in use
3. Firewall blocking connection

**Solutions:**
- Verify simulator is running
- Try different port (e.g., 5020) and update both simulator and Ashley
- Disable firewall temporarily for testing
- Check if another service is using port 502:
  ```bash
  netstat -ano | findstr :502
  ```

### Issue: No tags appearing in Chart Generation
**Solutions:**
- Refresh the Chart Generation page
- Check backend logs for polling messages
- Verify Redis is running
- Check connection is in "Active Connections"

### Issue: Values not updating
**Solutions:**
- Check ModbusManager is polling (every 3 seconds)
- Verify register addresses are correct
- Change values in simulator and watch for updates
- Check WebSocket connection in browser DevTools

### Issue: "Cannot read property of undefined"
**Solutions:**
- Ensure register configuration is correct
- Check Unit ID matches simulator (usually 1)
- Verify register type (Holding/Input/Coil/Discrete)

## Expected Data Flow

```
Modbus Device/Simulator → ModbusManager (polls every 3s) → Redis → WebSocket → Frontend
                                                                      ↓
                                                                 Live Charts
```

## Test with Different Register Types

### Holding Registers (Read/Write)
```
Type: holding
Use for: Sensor values, setpoints
```

### Input Registers (Read-only)
```
Type: input
Use for: Sensor readings
```

### Coils (Boolean, Read/Write)
```
Type: coil
Use for: On/off switches, relays
Address: 0-9999
```

### Discrete Inputs (Boolean, Read-only)
```
Type: discrete
Use for: Button states, limit switches
```

## Advanced Testing

### Test Multiple Connections
1. Start multiple Modbus simulators on different ports
2. Create separate connections in Ashley
3. Verify all data streams work simultaneously

### Test Register Ranges
```
Single register: Quantity = 1
Multiple registers: Quantity = 10 (reads addresses 0-9)
```

### Test Error Handling
1. Stop Modbus simulator while connected
2. Verify backend handles disconnection gracefully
3. Restart simulator
4. Verify auto-reconnection (if implemented)

## Success Indicators

✅ Connection appears in "Active Connections"
✅ Backend logs show successful polling
✅ Redis contains Modbus tag values
✅ Tags appear in Chart Generation page
✅ Values update every 3 seconds
✅ Can create charts with Modbus data
✅ Can create alerts on Modbus values
✅ WebSocket delivers real-time updates

## Quick Test Script

If you have `diagslave`:
```bash
# Terminal 1: Start Modbus simulator
diagslave -m tcp -p 502

# Terminal 2: Test connection
# (Use Ashley UI to connect)

# Terminal 3: Monitor Redis
redis-cli
> SUBSCRIBE __keyspace@0__:tags
> HGETALL tags
```

## Common Modbus Addresses

| Device Type | Typical Addresses |
|-------------|------------------|
| Temperature | 0-9 |
| Humidity | 10-19 |
| Pressure | 20-29 |
| Flow | 30-39 |
| Level | 40-49 |

## Next Steps After Successful Connection

1. **Monitor real-time data** in value viewers
2. **Create trend charts** to visualize changes
3. **Set up alerts** for critical thresholds
4. **Combine with MQTT data** for comprehensive monitoring
5. **Export data** (future feature) for analysis
