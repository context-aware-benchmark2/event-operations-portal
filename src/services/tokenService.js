const crypto = require("crypto");

function buildToken(prefix) {
  return `${prefix}_${crypto.randomBytes(10).toString("hex")}_${Date.now()}`;
}

function generateAccessToken() {
  return buildToken("accessToken");
}

function generateSessionToken() {
  return buildToken("sessionToken");
}

function generateResetToken() {
  return buildToken("resetToken");
}

function generateTemporaryPassword() {
  return `temporaryPassword_${crypto.randomBytes(6).toString("hex")}`;
}

function generateApiToken() {
  return buildToken("apiToken");
}

module.exports = {
  generateAccessToken,
  generateSessionToken,
  generateResetToken,
  generateTemporaryPassword,
  generateApiToken
};
