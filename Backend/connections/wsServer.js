const WebSocket = require("ws");
const tagsRepository = require("../repositories/tagRepository");

class WsRedisServer {
  constructor(port = 5000) {
    this.port = port;
    this.wss = null;

    // tag -> Set of WS clients
    this.subscribedClients = new Map();

    // tag -> Redis subscriber
    this.tagSubscribers = new Map();

    // userId -> Set of WS clients
    this.userClients = new Map();
  }

  async init() {
    this.wss = new WebSocket.Server({ port: this.port }, () => {
      console.log(`[App] WS server running on ws://localhost:${this.port}`);
    });

    this.wss.on("connection", (ws) => this.handleConnection(ws));
  }

  async stop() {
    console.log('[WS] Stopping WS server...');
    if (this.wss) {
      this.wss.close();
    }
    // Unsubscribe all Redis subscribers
    for (const [tag, subscriber] of this.tagSubscribers.entries()) {
      await tagsRepository.unsubscribe(subscriber);
    }
    this.tagSubscribers.clear();
    this.subscribedClients.clear();
    this.userClients.clear();
  }

  async handleConnection(ws) {
    console.log("✅ New client connected");

    ws.tags = new Set();

    ws.on("message", (msg) => this.handleMessage(ws, msg));
    ws.on("close", () => this.handleDisconnect(ws));
  }

  async handleMessage(ws, message) {
    try {
      const data = JSON.parse(message);

      if (data.action === "subscribe" && data.tag) {
        await this.subscribeClientToTag(ws, data.tag);
      }

      if (data.action === "unsubscribe" && data.tag) {
        await this.unsubscribeClientFromTag(ws, data.tag);
      }

      if (data.action === "identify" && data.userId) {
        this.identifyClient(ws, data.userId);
      }

      // Debug: print all tags and number of subscribers
      console.log("🌐 Tag subscriptions:");
      for (const [tag, clients] of this.subscribedClients.entries()) {
        console.log(tag, "clients:", clients.size);
      }
    } catch (err) {
      console.error("❌ Error handling WS message:", err);
    }
  }

  async subscribeClientToTag(ws, tag) {
    if (!ws.tags.has(tag)) {
      ws.tags.add(tag);

      // Add client to the subscribedClients map
      if (!this.subscribedClients.has(tag)) {
        this.subscribedClients.set(tag, new Set());
      }
      this.subscribedClients.get(tag).add(ws);

      // If no Redis subscriber exists for this tag, create one
      if (!this.tagSubscribers.has(tag)) {
        const subscriber = await tagsRepository.createSubscriber([tag], (t, value) => {
          const clients = this.subscribedClients.get(t);
          if (!clients) return;
          clients.forEach((client) => {
            if (client.readyState === WebSocket.OPEN) {
              client.send(JSON.stringify({ tag: t, value }));
            }
          });
        });
        this.tagSubscribers.set(tag, subscriber);
      }
    }
  }

  async unsubscribeClientFromTag(ws, tag) {
    ws.tags.delete(tag);
    const clients = this.subscribedClients.get(tag);
    if (clients) {
      clients.delete(ws);
      // If no clients remain, unsubscribe Redis and remove subscriber
      if (clients.size === 0) {
        const subscriber = this.tagSubscribers.get(tag);
        if (subscriber) {
          await tagsRepository.unsubscribe(subscriber);
          this.tagSubscribers.delete(tag);
        }
        this.subscribedClients.delete(tag);
      }
    }
  }

  async handleDisconnect(ws) {
    console.log("⚠️ Client disconnected");

    // Remove this client from all subscribed tags
    for (const tag of ws.tags) {
      await this.unsubscribeClientFromTag(ws, tag);
    }

    // Remove from user mapping
    if (ws.userId) {
      const clients = this.userClients.get(ws.userId);
      if (clients) {
        clients.delete(ws);
        if (clients.size === 0) this.userClients.delete(ws.userId);
      }
    }
  }

  identifyClient(ws, userId) {
    ws.userId = userId.toString();
    if (!this.userClients.has(userId.toString())) {
      this.userClients.set(userId.toString(), new Set());
    }
    this.userClients.get(userId.toString()).add(ws);
    console.log(`[WS] Client identified as user ${userId}`);
  }

  sendToUser(userId, data) {
    const clients = this.userClients.get(userId.toString());
    if (clients) {
      clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify(data));
        }
      });
    }
  }
}

module.exports = new WsRedisServer();
