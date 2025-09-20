class WSClient {
  constructor() {
    this.ws = null;
    this.listeners = {};
    this.globalListeners = [];
    this.subscribedTags = new Set();
    this.reconnectDelay = 1000; // start with 1s
    this.maxReconnectDelay = 10000; // max 10s
    this.url = 'ws://localhost:5000/ws';
    this.shouldReconnect = true;
  }

  connect() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) return;

    this.ws = new WebSocket(this.url);

    this.ws.onopen = () => {
      console.log('✅ WebSocket connected');
      this.reconnectDelay = 1000; // reset delay after successful connect

      // resubscribe all previously subscribed tags
      this.subscribedTags.forEach((tag) => {
        this.ws.send(JSON.stringify({ action: 'subscribe', tag }));
      });
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        const { tag, value } = data;

        if (this.listeners[tag]) {
          this.listeners[tag].forEach((cb) => cb(value));
        }
        this.globalListeners.forEach((cb) => cb(tag, value));
      } catch (err) {
        console.error('WS parse error:', err);
      }
    };

    this.ws.onclose = () => {
      console.log('⚠️ WebSocket disconnected');
      if (this.shouldReconnect) {
        setTimeout(() => {
          this.reconnectDelay = Math.min(this.reconnectDelay * 1.5, this.maxReconnectDelay);
          console.log(`🔄 Reconnecting WebSocket in ${this.reconnectDelay}ms...`);
          this.connect();
        }, this.reconnectDelay);
      }
    };

    this.ws.onerror = (err) => {
      console.error('WebSocket error:', err);
      this.ws.close();
    };
  }

  subscribe(tag, callback) {
    this.subscribedTags.add(tag);

    if (!this.listeners[tag]) this.listeners[tag] = [];
    if (callback) this.listeners[tag].push(callback);

    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.connect();
    } else {
      this.ws.send(JSON.stringify({ action: 'subscribe', tag }));
    }
  }

  unsubscribe(tag, callback) {
    if (!this.listeners[tag]) return;
    if (callback) {
      this.listeners[tag] = this.listeners[tag].filter((cb) => cb !== callback);
    }
    this.subscribedTags.delete(tag);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ action: 'unsubscribe', tag }));
    }
  }

  onTagUpdate(callback) {
    this.globalListeners.push(callback);
  }
}

const wsClient = new WSClient();
export default wsClient;
