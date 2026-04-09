const { redisClient } = require("../config/redis");

class RedisAccessTokenStore {
  key(userId) {
    return `eventops:accessToken:${userId}`;
  }

  async set(userId, accessToken) {
    await redisClient.set(this.key(userId), accessToken);
  }

  async get(userId) {
    return redisClient.get(this.key(userId));
  }
}

module.exports = new RedisAccessTokenStore();
