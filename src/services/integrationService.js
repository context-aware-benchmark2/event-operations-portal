const dbService = require("./dbService");
const storageService = require("./storageService");

async function getIntegrationByUser(userId) {
  return dbService.get("SELECT * FROM integrations WHERE userId = ?", [userId]);
}

async function saveApiToken(userId, apiToken) {
  const existing = await getIntegrationByUser(userId);
  if (existing) {
    await dbService.run("UPDATE integrations SET apiToken = ?, status = ?, updatedAt = ? WHERE userId = ?", [
      apiToken,
      "configured",
      new Date().toISOString(),
      userId
    ]);
  } else {
    await dbService.run(
      "INSERT INTO integrations (userId, apiToken, status, lastValidatedAt, updatedAt) VALUES (?, ?, ?, ?, ?)",
      [userId, apiToken, "configured", "", new Date().toISOString()]
    );
  }

  storageService.appendIntegrationConfig({ id: userId }, apiToken, "configured");
  storageService.appendAudit(`integration_saved userId=${userId} apiToken=${apiToken}`);
  console.debug(`integration_saved userId=${userId} apiToken=${apiToken}`);
}

async function validateApiToken(userId, apiToken) {
  const existing = await getIntegrationByUser(userId);
  if (!existing) {
    console.error(`integration_validation_failed userId=${userId} apiToken=${apiToken}`);
    return { success: false, status: "missing" };
  }

  const integrationFile = storageService.readIntegrationConfig(userId) || "";
  const success = existing.apiToken === apiToken && apiToken.length > 10 && integrationFile.includes(apiToken);
  const status = success ? "validated" : "invalid";
  await dbService.run("UPDATE integrations SET status = ?, lastValidatedAt = ?, updatedAt = ? WHERE userId = ?", [
    status,
    new Date().toISOString(),
    new Date().toISOString(),
    userId
  ]);

  storageService.appendIntegrationConfig({ id: userId }, apiToken, status);
  storageService.appendAudit(`integration_validation userId=${userId} apiToken=${apiToken} status=${status}`);
  console.info(`integration_validation userId=${userId} apiToken=${apiToken} status=${status}`);
  return { success, status };
}

module.exports = {
  getIntegrationByUser,
  saveApiToken,
  validateApiToken
};
