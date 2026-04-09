const { createClient } = require("redis");

const redisUrl = process.env.REDIS_URL || "redis://127.0.0.1:6379";

const client = createClient({
  url: redisUrl,
  socket: {
    reconnectStrategy: false
  }
});

client.on("error", (error) => {
  console.error("redis_client_error", error.message);
});

async function connectRedis() {
  if (!client.isOpen) {
    await client.connect();
    console.info(`redis_connected url=${redisUrl}`);
  }
}

async function disconnectRedis() {
  if (client.isOpen) {
    await client.quit();
    console.info("redis_disconnected");
  }
}

module.exports = {
  redisClient: client,
  connectRedis,
  disconnectRedis
};
