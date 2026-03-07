require("dotenv").config();
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");

const db = require("./db/db");
const UserRepository = require("./repositories/UserRepository");
const UserService = require("./services/userService");
const UserController = require("./controllers/userController");
const userRoutes = require("./routes/userRoutes");
const mqttRoutes = require("./routes/mqttRoutes");
const tagRoutes = require("./routes/tagRoutes");
const graphRoutes = require("./routes/graphRoutes");
const ragRoutes = require("./routes/ragRoutes");
const modbusRoutes = require("./routes/modbusRoutes");
const alertRoutes = require("./routes/alertRoutes");
const arRoutes = require("./routes/arRoutes");
const historyRoutes = require("./routes/historyRoutes");
const wsRedisServer = require("./connections/wsServer");
const { fetchGraphConfig } = require("./services/graphService");
console.log("[App] Initializing server components");
const redisClient = require("./db/redisClient");

const userRepository = new UserRepository(db);
const userService = new UserService(userRepository);
const userController = new UserController(userService);
const redisClientObj = redisClient.getRedisClient(); //required to start redis database


const app = express();
app.use(express.json());

// 🌐 Allow all CORS origins
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
}));

app.use(morgan("dev"));

// Routes
app.use("/api/users", userRoutes(userController));
app.use("/api/mqtt", mqttRoutes);
app.use("/api/tags", tagRoutes);
app.use("/api/chart", graphRoutes);
app.use('/api/rag', ragRoutes);
app.use("/api/modbus", modbusRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/ar", arRoutes);
app.use("/api/history", historyRoutes);


//start ws connection
wsRedisServer.init()

// Initialize MQTT Manager to handle active broker connections
const mqttManager = require("./mqtt/mqttManager");
mqttManager.init();

// Initialize Modbus Manager
const modbusManager = require("./mqtt/modbusManager");
modbusManager.init();

// Initialize Alert Monitoring
const alertService = require("./services/alertService");
alertService.init(); // Starts rule caching and Redis subscription

// Start real-time historical data subscription for all tags (Default protocol + External)
const tagsService = require("./services/tagService");
tagsService.startHistoricalSubscription();

const port = process.env.PORT || 3000;
const server = app.listen(port, () => {
  console.log(`[App] Server started on port ${port}`);
});


// Graceful shutdown
["SIGINT", "SIGTERM"].forEach(signal => {
  process.on(signal, async () => {
    console.log(`\n[App] ${signal} received, shutting down...`);
    try {
      // 1. Stop high-level services
      await alertService.stop();
      await wsRedisServer.stop();

      // 2. Disconnect industrial protocols
      await mqttManager.disconnectAll();
      await modbusManager.disconnectAll();

      // 3. Close database connections
      await db.end();
      console.log("[DB] Postgres connection pool closed");

      const { disconnectRedis } = require("./db/redisClient");
      await disconnectRedis();
    } catch (err) {
      console.error("[Shutdown] Error during cleanup:", err.message);
    }

    server.close(() => {
      console.log("[App] HTTP server closed");
      process.exit(0);
    });

    // Forced exit if server.close takes too long
    setTimeout(() => {
      console.error("[Shutdown] Forceful exit...");
      process.exit(1);
    }, 10000);
  });
});
