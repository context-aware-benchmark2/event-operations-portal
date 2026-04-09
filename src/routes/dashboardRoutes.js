const express = require("express");
const dbService = require("../services/dbService");
const verificationService = require("../services/verificationService");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

async function loadDashboardData(userId) {
  const noticesCountRow = await dbService.get("SELECT COUNT(*) as count FROM notices");
  const coordinatorCountRow = await dbService.get(
    "SELECT COUNT(*) as count FROM users WHERE role = 'event_coordinator'"
  );
  const integration = await dbService.get("SELECT * FROM integrations WHERE userId = ?", [userId]);
  return {
    noticesCount: noticesCountRow.count,
    coordinatorCount: coordinatorCountRow.count,
    integration
  };
}

router.get("/dashboard", requireAuth, async (req, res) => {
  const data = await loadDashboardData(req.session.user.id);

  res.render("dashboard/index", {
    pageTitle: "Dashboard",
    user: req.session.user,
    noticesCount: data.noticesCount,
    coordinatorCount: data.coordinatorCount,
    integration: data.integration,
    accessVerification: null,
    sessionVerification: null,
    accessState: "Unknown",
    sessionState: "Unknown",
    accessCheckedAt: null,
    sessionCheckedAt: null
  });
});

router.post("/dashboard/verify-access-token", requireAuth, async (req, res) => {
  const clientAccessToken =
    req.session.accessToken || req.body.accessToken || req.headers["x-client-access-token"] || "";
  const valid = await verificationService.verifyAccessToken(req.session.user.id, clientAccessToken);
  const data = await loadDashboardData(req.session.user.id);
  const checkedAt = new Date().toISOString();

  res.render("dashboard/index", {
    pageTitle: "Dashboard",
    user: req.session.user,
    noticesCount: data.noticesCount,
    coordinatorCount: data.coordinatorCount,
    integration: data.integration,
    accessVerification: valid ? "Access token verified." : "Access token verification failed.",
    sessionVerification: null,
    accessState: valid ? "Active" : "Invalid",
    sessionState: "Unknown",
    accessCheckedAt: checkedAt,
    sessionCheckedAt: null
  });
});

router.post("/dashboard/verify-session-token", requireAuth, async (req, res) => {
  const clientSessionToken =
    req.session.sessionToken || req.body.sessionToken || req.headers["x-client-session-token"] || "";
  const valid = await verificationService.verifySessionToken(
    req.sessionID,
    req.session.user.id,
    clientSessionToken
  );
  const data = await loadDashboardData(req.session.user.id);
  const checkedAt = new Date().toISOString();

  res.render("dashboard/index", {
    pageTitle: "Dashboard",
    user: req.session.user,
    noticesCount: data.noticesCount,
    coordinatorCount: data.coordinatorCount,
    integration: data.integration,
    accessVerification: null,
    sessionVerification: valid ? "Session token verified." : "Session token verification failed.",
    accessState: "Unknown",
    sessionState: valid ? "Active" : "Invalid",
    accessCheckedAt: null,
    sessionCheckedAt: checkedAt
  });
});

router.get("/account-state", requireAuth, async (req, res) => {
  const user = await dbService.get(
    "SELECT id, fullName, email, role, password, temporaryPassword, accessToken, resetToken, lastSessionToken, region, active FROM users WHERE id = ?",
    [req.session.user.id]
  );
  res.render("dashboard/account-state", {
    pageTitle: "Account State",
    user: req.session.user,
    accountState: user
  });
});

module.exports = router;
