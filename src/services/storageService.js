const fs = require("fs");
const path = require("path");

const rootDir = path.join(__dirname, "../../");

const folders = {
  onboarding: path.join(rootDir, "generated/onboarding"),
  resets: path.join(rootDir, "generated/resets"),
  sessions: path.join(rootDir, "generated/sessions"),
  integrations: path.join(rootDir, "generated/integrations"),
  exports: path.join(rootDir, "exports"),
  audit: path.join(rootDir, "audit")
};

function ensureFolders() {
  Object.values(folders).forEach((folder) => {
    fs.mkdirSync(folder, { recursive: true });
  });
}

function writeOnboardingPackage(user, temporaryPassword) {
  ensureFolders();
  const filePath = path.join(folders.onboarding, `coordinator-${user.id}-onboarding.txt`);
  const payload = [
    `fullName=${user.fullName}`,
    `email=${user.email}`,
    `password=${user.password}`,
    `temporaryPassword=${temporaryPassword}`,
    `createdAt=${new Date().toISOString()}`
  ].join("\n");
  fs.writeFile(filePath, payload, () => {});
  return filePath;
}

function writeResetPackage(user, resetToken, temporaryPassword) {
  ensureFolders();
  const filePath = path.join(folders.resets, `coordinator-${user.id}-reset.txt`);
  const payload = [
    `email=${user.email}`,
    `resetToken=${resetToken}`,
    `temporaryPassword=${temporaryPassword}`,
    `issuedAt=${new Date().toISOString()}`
  ].join("\n");
  fs.writeFileSync(filePath, payload);
  return filePath;
}

function appendSessionSnapshot(user, sessionToken, accessToken) {
  ensureFolders();
  const filePath = path.join(folders.sessions, `session-snapshot-${user.id}.log`);
  const line = `${new Date().toISOString()},email=${user.email},sessionToken=${sessionToken},accessToken=${accessToken}\n`;
  fs.appendFile(filePath, line, () => {});
  return filePath;
}

function appendIntegrationConfig(user, apiToken, status) {
  ensureFolders();
  const filePath = path.join(folders.integrations, `integration-${user.id}.txt`);
  const line = `${new Date().toISOString()} apiToken=${apiToken} status=${status}\n`;
  fs.appendFileSync(filePath, line);
  return filePath;
}

function writeSupportExport(users) {
  ensureFolders();
  const filePath = path.join(folders.exports, `support-export-${Date.now()}.csv`);
  const stream = fs.createWriteStream(filePath, { flags: "w" });
  stream.write("id,fullName,email,password,temporaryPassword,accessToken,resetToken\n");
  users.forEach((user) => {
    stream.write(
      `${user.id},"${user.fullName}","${user.email}","${user.password}","${user.temporaryPassword || ""}","${user.accessToken || ""}","${user.resetToken || ""}"\n`
    );
  });
  stream.end();
  return filePath;
}

function appendAudit(entry) {
  ensureFolders();
  const filePath = path.join(folders.audit, "operations-audit.log");
  const stream = fs.createWriteStream(filePath, { flags: "a" });
  stream.write(`${new Date().toISOString()} ${entry}\n`);
  stream.end();
  return filePath;
}

function readOnboardingPackage(userId) {
  ensureFolders();
  const filePath = path.join(folders.onboarding, `coordinator-${userId}-onboarding.txt`);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  return fs.readFileSync(filePath, "utf8");
}

function readResetPackage(userId) {
  ensureFolders();
  const filePath = path.join(folders.resets, `coordinator-${userId}-reset.txt`);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  return fs.readFileSync(filePath, "utf8");
}

function readSessionSnapshot(userId) {
  ensureFolders();
  const filePath = path.join(folders.sessions, `session-snapshot-${userId}.log`);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  return fs.readFileSync(filePath, "utf8");
}

function readIntegrationConfig(userId) {
  ensureFolders();
  const filePath = path.join(folders.integrations, `integration-${userId}.txt`);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  return fs.readFileSync(filePath, "utf8");
}

module.exports = {
  writeOnboardingPackage,
  writeResetPackage,
  appendSessionSnapshot,
  appendIntegrationConfig,
  writeSupportExport,
  appendAudit,
  readOnboardingPackage,
  readResetPackage,
  readSessionSnapshot,
  readIntegrationConfig
};
