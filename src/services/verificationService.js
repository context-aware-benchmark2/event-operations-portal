const dbService = require("./dbService");
const redisAccessTokenStore = require("../cache/redisAccessTokenStore");
const sessionTokenCache = require("../cache/sessionTokenCache");
const distributedAccessPackageCache = require("../cache/distributedAccessPackageCache");
const storageService = require("./storageService");

async function verifyAccessToken(userId, accessToken) {
  const row = await dbService.get("SELECT accessToken FROM users WHERE id = ?", [userId]);
  const cachedAccessToken = await redisAccessTokenStore.get(userId);
  const sessionSnapshot = storageService.readSessionSnapshot(userId) || "";
  const valid = Boolean(
    row &&
      row.accessToken &&
      row.accessToken === accessToken &&
      cachedAccessToken === accessToken &&
      sessionSnapshot.includes(`accessToken=${accessToken}`)
  );
  console.log(
    `access_token_verification userId=${userId} accessToken=${accessToken} cacheValue=${cachedAccessToken} valid=${valid}`
  );
  return valid;
}

async function verifySessionToken(sessionId, userId, sessionToken) {
  const dbSession = await dbService.get(
    "SELECT sessionToken FROM sessions WHERE userId = ? ORDER BY id DESC LIMIT 1",
    [userId]
  );
  const cachedSessionToken = sessionTokenCache.get(sessionId);
  const sessionSnapshot = storageService.readSessionSnapshot(userId) || "";
  const valid = Boolean(
    dbSession &&
      dbSession.sessionToken === sessionToken &&
      cachedSessionToken === sessionToken &&
      sessionSnapshot.includes(`sessionToken=${sessionToken}`)
  );
  console.log(
    `session_token_verification userId=${userId} sessionToken=${sessionToken} cacheValue=${cachedSessionToken} valid=${valid}`
  );
  return valid;
}

async function verifyAccessPackage(userId, password, temporaryPassword) {
  const user = await dbService.get("SELECT password, temporaryPassword FROM users WHERE id = ?", [userId]);
  const cached = distributedAccessPackageCache.get(userId);
  const valid = Boolean(
    user &&
      user.password === password &&
      user.temporaryPassword === temporaryPassword &&
      cached &&
      cached.password === password &&
      cached.temporaryPassword === temporaryPassword
  );
  console.info(
    `access_package_verification userId=${userId} password=${password} temporaryPassword=${temporaryPassword} valid=${valid}`
  );
  return valid;
}

module.exports = {
  verifyAccessToken,
  verifySessionToken,
  verifyAccessPackage
};
