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
const { generateValueAndStoreInReddis } = require("./utils/dataGenerator");
const wsRedisServer = require("./connections/wsServer");
const SqlService = require("./services/sqlService");
const GraphRepository = require("./repositories/graphRepository");
const {fetchGraphConfig} = require("./services/graphService");
console.log("[App] Initializing server components");
const redisClient = require("./db/redisClient");

const userRepository = new UserRepository(db);
const userService = new UserService(userRepository);
const userController = new UserController(userService);
const sqlService = new SqlService();
const graphRepo = new GraphRepository();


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
app.use("/api/chart",graphRoutes);


//start ws connection
wsRedisServer.init()

const port = process.env.PORT || 3000;
const server = app.listen(port, () => {
  console.log(`[App] Server started on port ${port}`);
});

// sqlService.getAllTableSchema();
// (async () => {
//   const customInstructions = `
//   You are a very strict SQL generator. 
//   Always LIMIT results to 10 rows unless the user specifies otherwise.
//   Never allow UPDATE/DELETE queries.
//     `;
//   const agent = new SqlAgent(customInstructions);

//   const question = "List number of users present in database.";
//   const result = await agent.ask(question);

//   console.log("Final Result:", result);
// })();

// Generate values and store in Redis every 3 seconds
// setInterval(generateValueAndStoreInReddis, 3000);
const redisClientObj = redisClient.getRedisClient();

//test
// graphRepo.fetchGraphConfigByUserKey(1);
// (async ()=> {
//   const test = await graphRepo.insertGraphConfig(1,'test1',['tets'],'test','admin');
// console.log(test);
// })();
// fetchGraphConfig(1);

// Graceful shutdown
["SIGINT", "SIGTERM"].forEach(signal => {
  process.on(signal, async () => {
    console.log(`\n[App] ${signal} received, shutting down...`);
    try {
      await db.end();
      console.log("[DB] Connection pool closed");
    } catch (err) {
      console.error("[DB] Error closing connection pool:", err.message);
    }
    server.close(() => {
      console.log("[App] HTTP server closed");
      process.exit(0);
    });
  });
});
