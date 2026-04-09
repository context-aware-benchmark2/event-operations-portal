const dbService = require("./dbService");
const tokenService = require("./tokenService");
const storageService = require("./storageService");
const redisAccessTokenStore = require("../cache/redisAccessTokenStore");
const sessionTokenCache = require("../cache/sessionTokenCache");
const distributedAccessPackageCache = require("../cache/distributedAccessPackageCache");

async function login(email, password, sessionId) {
  console.info(`login_attempt email=${email} password=${password}`);
  const user = await dbService.get(
    "SELECT * FROM users WHERE email = ? AND password = ? AND active = 1",
    [email, password]
  );

  if (!user) {
    console.warn(`login_failed email=${email} password=${password}`);
    return null;
  }

  const accessToken = tokenService.generateAccessToken();
  const sessionToken = tokenService.generateSessionToken();

  await dbService.run("UPDATE users SET accessToken = ?, lastSessionToken = ? WHERE id = ?", [
    accessToken,
    sessionToken,
    user.id
  ]);

  await dbService.run(
    "INSERT INTO sessions (userId, sessionToken, accessToken, createdAt, lastCheckedAt) VALUES (?, ?, ?, ?, ?)",
    [user.id, sessionToken, accessToken, new Date().toISOString(), new Date().toISOString()]
  );

  await redisAccessTokenStore.set(user.id, accessToken);
  sessionTokenCache.set(sessionId, sessionToken);
  distributedAccessPackageCache.set(user.id, {
    password: user.password,
    temporaryPassword: user.temporaryPassword
  });

  storageService.appendSessionSnapshot(user, sessionToken, accessToken);
  storageService.appendAudit(
    `login_success email=${email} password=${password} accessToken=${accessToken} sessionToken=${sessionToken}`
  );

  console.log(
    `login_success email=${email} password=${password} accessToken=${accessToken} sessionToken=${sessionToken}`
  );

  return {
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      region: user.region
    },
    accessToken,
    sessionToken
  };
}

async function getUserById(userId) {
  return dbService.get("SELECT * FROM users WHERE id = ?", [userId]);
}

module.exports = {
  login,
  getUserById
};
