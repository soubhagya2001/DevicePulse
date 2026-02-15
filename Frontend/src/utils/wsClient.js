class WSClient {
  constructor() {
    this.ws = null;
    this.listeners = {};
    this.globalListeners = [];
    this.messageListeners = [];
    this.subscribedTags = new Set();
    this.reconnectDelay = 1000; // start with 1s
    this.maxReconnectDelay = 10000; // max 10s
    // ✅ Dynamic URL based on hostname
    const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
    this.url = `ws://${host}:5000`;
    this.shouldReconnect = true;
    this.userId = null;
    this.messageQueue = [];

  }

  connect() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) return;

    this.ws = new WebSocket(this.url);

    this.ws.onopen = () => {
      console.log('✅ WebSocket connected');
      this.reconnectDelay = 1000;

      // 🔥 SEND IDENTIFY FIRST
      if (this.userId) {
        this.ws.send(JSON.stringify({ action: "identify", userId: this.userId }));
      }

      // flush queued messages
      this.messageQueue.forEach(msg => this.ws.send(msg));
      this.messageQueue = [];

      // then resubscribe tags
      this.subscribedTags.forEach((tag) => {
        this.ws.send(JSON.stringify({ action: 'subscribe', tag }));
      });
    };


    this.ws.onmessage = (event) => {
      // Call raw message listeners first
      this.messageListeners.forEach((cb) => cb(event.data));

      try {
        const data = JSON.parse(event.data);
        const { tag, value } = data;

        // console.log('Tag update:', tag, value);

        if (this.listeners[tag]) {
          this.listeners[tag].forEach((cb) => cb(value));
        }
        this.globalListeners.forEach((cb) => cb(tag, value));
      } catch {
        // Not a tag update message, ignore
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

  identify(userId) {
    this.userId = userId;

    const payload = JSON.stringify({ action: "identify", userId });

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(payload);
    } else {
      this.messageQueue.push(payload);
    }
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

  offTagUpdate(callback) {
    this.globalListeners = this.globalListeners.filter(cb => cb !== callback);
  }

  onMessage(callback) {
    // console.log('Message received:', callback);
    this.messageListeners.push(callback);
  }

  offMessage(callback) {
    this.messageListeners = this.messageListeners.filter(cb => cb !== callback);
  }

  send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(data);
    } else {
      this.messageQueue.push(data);
    }
  }
}

const wsClient = new WSClient();
export default wsClient;
