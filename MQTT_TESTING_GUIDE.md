# MQTT Connection Testing Guide

## Prerequisites
✅ Backend running on port 3000
✅ Frontend running on port 5173
✅ MQTT test generator running (e:\Ashley\Test\mqtt-generator\publisher.js)

## Step 1: Connect to MQTT Broker

1. **Navigate to Connect MQTT page**
   - Click "Connect MQTT" in the sidebar
   - Or go to: http://localhost:5173/connect-mqtt

2. **Fill in connection details:**
   ```
   Broker Type: MQTT
   Host: localhost (or broker.hivemq.com for public broker)
   Port: 1883
   Topics: test/topic,sensor/temperature,sensor/humidity
   Username: (leave empty for local broker)
   Password: (leave empty for local broker)
   ```

3. **Click "Connect"**
   - You should see "✅ MQTT connection successful!"
   - The connection will appear in "Active Connections" section

## Step 2: Verify MQTT Data Flow

### Check Backend Logs
Look for these messages in the backend terminal:
```
[MqttManager] Connected to MQTT broker: localhost:1883
[MqttManager] Subscribed to topics: test/topic, sensor/temperature, sensor/humidity
[MqttManager] Message received on test/topic: <value>
[Redis] Published to tags: test/topic = <value>
```

### Check Frontend (Chart Generation Page)

1. **Go to Chart Generation page**
   - Click "Chart Generation" in sidebar
   - Or go to: http://localhost:5173/chart-generation

2. **Check Available Tags**
   - Look in the left sidebar under "MQTT Topics"
   - You should see your topics listed (e.g., test/topic, sensor/temperature)
   - If topics don't appear, refresh the page

3. **Test Real-Time Updates**
   - Select an MQTT topic tag
   - Ask AI: "create a label"
   - You should see live values updating in real-time

## Step 3: Test with Public MQTT Broker (Alternative)

If you don't have a local MQTT broker:

1. **Use HiveMQ Public Broker:**
   ```
   Host: broker.hivemq.com
   Port: 1883
   Topics: test/ashley/sensor1,test/ashley/sensor2
   ```

2. **Publish test messages using MQTT.fx or mosquitto_pub:**
   ```bash
   mosquitto_pub -h broker.hivemq.com -t test/ashley/sensor1 -m "42.5"
   ```

## Step 4: Verify WebSocket Connection

1. **Open Browser DevTools** (F12)
2. **Go to Network tab**
3. **Filter by "WS" (WebSocket)**
4. **Look for connection to:** `ws://localhost:5000/ws`
5. **Check messages:**
   - Should see subscribe messages
   - Should see tag update messages with values

## Troubleshooting

### Issue: Topics not appearing in Chart Generation
**Solution:**
- Refresh the Chart Generation page
- Check backend logs for MQTT connection success
- Verify MQTT broker is running and accessible

### Issue: No real-time updates
**Solution:**
- Check WebSocket connection in DevTools
- Verify MQTT publisher is sending messages
- Check Redis is running (should be on port 6379)

### Issue: "Connection failed"
**Solution:**
- Verify MQTT broker is running
- Check host and port are correct
- For local broker, ensure no firewall blocking
- Try public broker (broker.hivemq.com) to test

## Expected Flow

```
MQTT Publisher → MQTT Broker → Backend MqttManager → Redis → WebSocket → Frontend
                                                              ↓
                                                         Chart Updates
```

## Test Commands

### Start MQTT Test Publisher
```bash
cd e:\Ashley\Test\mqtt-generator
node publisher.js
```

### Check Redis Data
```bash
redis-cli
> HGETALL tags
```

### Monitor Backend Logs
Watch for:
- `[MqttManager] Connected to MQTT broker`
- `[MqttManager] Message received`
- `[Redis] Published to tags`

## Success Indicators

✅ Connection appears in "Active Connections"
✅ Topics appear under "MQTT Topics" in Chart Generation
✅ Backend logs show message reception
✅ WebSocket shows in DevTools Network tab
✅ Real-time values update in charts/labels
✅ Can create charts with MQTT topics
✅ Can create alerts on MQTT topics

## Next Steps After Successful Connection

1. **Create a Value Viewer:**
   - Select MQTT topics
   - Ask: "create a label"
   - See live values

2. **Create a Chart:**
   - Select MQTT topics
   - Ask: "create a line chart"
   - See live graph

3. **Create an Alert:**
   - Select MQTT topic
   - Ask: "alert me when sensor/temperature > 30"
   - Get notifications when condition is met
