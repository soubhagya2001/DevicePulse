// wsClient.js
class WSClient {
  constructor() {
    this.ws = null;
    this.listeners = {}; // { tagName: [callback1, callback2] }
    this.globalListeners = []; // [(tag, value) => {}]
  }

  connect() {
    if (!this.ws || this.ws.readyState === WebSocket.CLOSED) {
      this.ws = new WebSocket("ws://localhost:5000/ws");

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          const tag = data.tag;
          const value = data.value;

          // tag-specific listeners
          if (this.listeners[tag]) {
            this.listeners[tag].forEach((cb) => cb(value));
          }

          // global listeners
          this.globalListeners.forEach((cb) => cb(tag, value));
        } catch (err) {
          console.error("WS parse error:", err);
        }
      };

      this.ws.onopen = () => console.log("✅ WebSocket connected");
      this.ws.onclose = () => console.log("⚠️ WebSocket disconnected");
      this.ws.onerror = (err) => console.error("WebSocket error:", err);
    }
  }

  subscribe(tag, callback) {
    if (!this.listeners[tag]) this.listeners[tag] = [];
    if (callback) {
      this.listeners[tag].push(callback);
    }

    const sendMessage = () => {
      const msg = JSON.stringify({ action: "subscribe", tag });
      console.log("➡️ Sending WS message:", msg);
      this.ws.send(msg);
    };

    if (!this.ws) {
      this.connect();
    }

    if (this.ws.readyState === WebSocket.OPEN) {
      sendMessage();
    } else {
      this.ws.addEventListener("open", sendMessage, { once: true });
    }
  }

  unsubscribe(tag, callback) {
    if (!this.listeners[tag]) return;
    if (callback) {
      this.listeners[tag] = this.listeners[tag].filter((cb) => cb !== callback);
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ action: "unsubscribe", tag }));
    }
  }

  // 🔹 Global update handler (used in ChartPage)
  onTagUpdate(callback) {
    this.globalListeners.push(callback);
  }
}

const wsClient = new WSClient();
export default wsClient;
