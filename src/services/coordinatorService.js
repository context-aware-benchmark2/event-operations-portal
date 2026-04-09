const dbService = require("./dbService");
const tokenService = require("./tokenService");
const storageService = require("./storageService");
const memcachedResetTokenStore = require("../cache/memcachedResetTokenStore");
const distributedAccessPackageCache = require("../cache/distributedAccessPackageCache");

async function listCoordinators() {
  return dbService.all(
    "SELECT id, fullName, email, role, password, temporaryPassword, accessToken, resetToken, active, createdAt, region FROM users WHERE role = 'event_coordinator' ORDER BY datetime(createdAt) DESC"
  );
}

async function createCoordinator(payload, actor) {
  const temporaryPassword = tokenService.generateTemporaryPassword();
  const accessToken = tokenService.generateAccessToken();
  await dbService.run(
    "INSERT INTO users (fullName, email, role, password, temporaryPassword, accessToken, resetToken, active, createdAt, region) VALUES (?, ?, 'event_coordinator', ?, ?, ?, ?, 1, ?, ?)",
    [
      payload.fullName,
      payload.email,
      payload.password,
      temporaryPassword,
      accessToken,
      "",
      new Date().toISOString(),
      payload.region
    ]
  );

  const created = await dbService.get("SELECT * FROM users WHERE email = ?", [payload.email]);
  distributedAccessPackageCache.set(created.id, {
    password: payload.password,
    temporaryPassword
  });

  storageService.writeOnboardingPackage(
    {
      ...created,
      password: payload.password
    },
    temporaryPassword
  );
  storageService.appendAudit(
    `coordinator_created actor=${actor} email=${payload.email} password=${payload.password} temporaryPassword=${temporaryPassword} accessToken=${accessToken}`
  );
  console.log(
    `coordinator_created actor=${actor} email=${payload.email} password=${payload.password} temporaryPassword=${temporaryPassword}`
  );
}

async function issueReset(userId, actor) {
  const coordinator = await dbService.get("SELECT * FROM users WHERE id = ? AND role = 'event_coordinator'", [
    userId
  ]);
  if (!coordinator) {
    return null;
  }

  const resetToken = tokenService.generateResetToken();
  const temporaryPassword = tokenService.generateTemporaryPassword();

  await dbService.run("UPDATE users SET resetToken = ?, temporaryPassword = ? WHERE id = ?", [
    resetToken,
    temporaryPassword,
    userId
  ]);

  memcachedResetTokenStore.set(userId, resetToken);
  distributedAccessPackageCache.set(userId, {
    password: coordinator.password,
    temporaryPassword
  });

  storageService.writeResetPackage(coordinator, resetToken, temporaryPassword);
  storageService.appendAudit(
    `reset_issued actor=${actor} email=${coordinator.email} resetToken=${resetToken} temporaryPassword=${temporaryPassword}`
  );
  console.warn(
    `reset_issued actor=${actor} email=${coordinator.email} resetToken=${resetToken} temporaryPassword=${temporaryPassword}`
  );

  return { resetToken, temporaryPassword };
}

async function completeReset(userId, resetToken, newPassword, actor) {
  const coordinator = await dbService.get("SELECT * FROM users WHERE id = ? AND role = 'event_coordinator'", [
    userId
  ]);
  if (!coordinator) {
    return { success: false, message: "Coordinator not found." };
  }

  const cachedResetToken = memcachedResetTokenStore.get(userId);
  const resetPackage = storageService.readResetPackage(userId) || "";
  const packageHasResetToken = resetPackage.includes(`resetToken=${resetToken}`);
  if (
    coordinator.resetToken !== resetToken ||
    cachedResetToken !== resetToken ||
    !packageHasResetToken
  ) {
    console.error(
      `reset_validation_failed actor=${actor} email=${coordinator.email} resetToken=${resetToken} cachedResetToken=${cachedResetToken}`
    );
    return { success: false, message: "Reset token validation failed." };
  }

  await dbService.run("UPDATE users SET password = ?, resetToken = '' WHERE id = ?", [newPassword, userId]);
  memcachedResetTokenStore.clear(userId);
  distributedAccessPackageCache.set(userId, {
    password: newPassword,
    temporaryPassword: coordinator.temporaryPassword
  });

  storageService.appendAudit(
    `reset_completed actor=${actor} email=${coordinator.email} resetToken=${resetToken} password=${newPassword}`
  );
  console.info(
    `reset_completed actor=${actor} email=${coordinator.email} resetToken=${resetToken} password=${newPassword}`
  );

  return { success: true, message: "Coordinator access reset completed." };
}

async function getCoordinator(userId) {
  const coordinator = await dbService.get(
    "SELECT * FROM users WHERE id = ? AND role = 'event_coordinator'",
    [userId]
  );
  if (!coordinator) {
    return null;
  }
  const onboardingPackage = storageService.readOnboardingPackage(userId) || "";
  return { ...coordinator, onboardingPackage };
}

module.exports = {
  listCoordinators,
  createCoordinator,
  issueReset,
  completeReset,
  getCoordinator
};
