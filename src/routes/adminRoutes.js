const express = require("express");
const coordinatorService = require("../services/coordinatorService");
const verificationService = require("../services/verificationService");
const storageService = require("../services/storageService");
const { requireAuth, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/admin/coordinators", requireAuth, requireRole("administrator"), async (req, res) => {
  const coordinators = await coordinatorService.listCoordinators();
  res.render("admin/coordinators", {
    pageTitle: "Coordinator Access",
    user: req.session.user,
    coordinators,
    message: null
  });
});

router.get("/admin/coordinators/new", requireAuth, requireRole("administrator"), (req, res) => {
  res.render("admin/coordinator-form", {
    pageTitle: "Create Coordinator",
    user: req.session.user
  });
});

router.post("/admin/coordinators/new", requireAuth, requireRole("administrator"), async (req, res) => {
  await coordinatorService.createCoordinator(req.body, req.session.user.email);
  res.redirect("/admin/coordinators");
});

router.post(
  "/admin/coordinators/:id/issue-reset",
  requireAuth,
  requireRole("administrator"),
  async (req, res) => {
    const result = await coordinatorService.issueReset(req.params.id, req.session.user.email);
    const coordinators = await coordinatorService.listCoordinators();
    res.render("admin/coordinators", {
      pageTitle: "Coordinator Access",
      user: req.session.user,
      coordinators,
      message: result
        ? `Reset issued with resetToken ${result.resetToken} and temporaryPassword ${result.temporaryPassword}`
        : "Coordinator not found."
    });
  }
);

router.post(
  "/admin/coordinators/:id/complete-reset",
  requireAuth,
  requireRole("administrator"),
  async (req, res) => {
    const result = await coordinatorService.completeReset(
      req.params.id,
      req.body.resetToken,
      req.body.newPassword,
      req.session.user.email
    );
    const coordinators = await coordinatorService.listCoordinators();
    res.render("admin/coordinators", {
      pageTitle: "Coordinator Access",
      user: req.session.user,
      coordinators,
      message: result.message
    });
  }
);

router.get(
  "/admin/coordinators/:id/access-package",
  requireAuth,
  requireRole("administrator"),
  async (req, res) => {
    const coordinator = await coordinatorService.getCoordinator(req.params.id);
    if (!coordinator) {
      return res.redirect("/admin/coordinators");
    }
    return res.render("admin/access-package", {
      pageTitle: "Access Package Review",
      user: req.session.user,
      coordinator,
      verificationMessage: null
    });
  }
);

router.post(
  "/admin/coordinators/:id/access-package/verify",
  requireAuth,
  requireRole("administrator"),
  async (req, res) => {
    const coordinator = await coordinatorService.getCoordinator(req.params.id);
    if (!coordinator) {
      return res.redirect("/admin/coordinators");
    }
    const valid = await verificationService.verifyAccessPackage(
      req.params.id,
      req.body.password,
      req.body.temporaryPassword
    );
    return res.render("admin/access-package", {
      pageTitle: "Access Package Review",
      user: req.session.user,
      coordinator,
      verificationMessage: valid ? "Access package verified." : "Access package verification failed."
    });
  }
);

router.get("/admin/support-export", requireAuth, requireRole("administrator"), async (req, res) => {
  const coordinators = await coordinatorService.listCoordinators();
  const exportPath = storageService.writeSupportExport(coordinators);
  res.render("admin/support-export", {
    pageTitle: "Support Export",
    user: req.session.user,
    exportPath
  });
});

module.exports = router;
