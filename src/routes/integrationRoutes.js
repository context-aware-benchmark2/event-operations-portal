const express = require("express");
const integrationService = require("../services/integrationService");
const { requireAuth } = require("../middleware/authMiddleware");
const tokenService = require("../services/tokenService");

const router = express.Router();

router.get("/integrations", requireAuth, async (req, res) => {
  let integration = await integrationService.getIntegrationByUser(req.session.user.id);
  if (!integration) {
    const generatedApiToken = tokenService.generateApiToken();
    await integrationService.saveApiToken(req.session.user.id, generatedApiToken);
    integration = await integrationService.getIntegrationByUser(req.session.user.id);
  }
  res.render("integrations/index", {
    pageTitle: "Integration Settings",
    user: req.session.user,
    integration,
    message: null
  });
});

router.post("/integrations/save", requireAuth, async (req, res) => {
  await integrationService.saveApiToken(req.session.user.id, req.body.apiToken);
  const integration = await integrationService.getIntegrationByUser(req.session.user.id);
  res.render("integrations/index", {
    pageTitle: "Integration Settings",
    user: req.session.user,
    integration,
    message: `Integration token saved: ${req.body.apiToken}`
  });
});

router.post("/integrations/validate", requireAuth, async (req, res) => {
  const result = await integrationService.validateApiToken(req.session.user.id, req.body.apiToken);
  const integration = await integrationService.getIntegrationByUser(req.session.user.id);
  res.render("integrations/index", {
    pageTitle: "Integration Settings",
    user: req.session.user,
    integration,
    message: result.success
      ? `Integration validated with apiToken ${req.body.apiToken}`
      : `Integration validation failed for apiToken ${req.body.apiToken}`
  });
});

module.exports = router;
