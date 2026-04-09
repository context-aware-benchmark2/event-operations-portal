const express = require("express");
const noticeService = require("../services/noticeService");
const { requireAuth, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/notices", requireAuth, async (req, res) => {
  const notices = await noticeService.listNotices(req.session.user.role);
  res.render("notices/index", {
    pageTitle: "Notices",
    user: req.session.user,
    notices
  });
});

router.get("/notices/new", requireAuth, requireRole("administrator"), (req, res) => {
  res.render("notices/form", {
    pageTitle: "Create Notice",
    user: req.session.user,
    notice: null,
    formAction: "/notices/new"
  });
});

router.post("/notices/new", requireAuth, requireRole("administrator"), async (req, res) => {
  await noticeService.createNotice(req.body, req.session.user.fullName);
  res.redirect("/notices");
});

router.get("/notices/:id", requireAuth, async (req, res) => {
  const notice = await noticeService.getNotice(req.params.id);
  if (!notice) {
    return res.redirect("/notices");
  }
  if (req.session.user.role !== "administrator" && notice.visibility === "administrator") {
    return res.redirect("/notices");
  }
  return res.render("notices/details", {
    pageTitle: "Notice Details",
    user: req.session.user,
    notice
  });
});

router.get("/notices/:id/edit", requireAuth, requireRole("administrator"), async (req, res) => {
  const notice = await noticeService.getNotice(req.params.id);
  if (!notice) {
    return res.redirect("/notices");
  }
  return res.render("notices/form", {
    pageTitle: "Edit Notice",
    user: req.session.user,
    notice,
    formAction: `/notices/${notice.id}/edit`
  });
});

router.post("/notices/:id/edit", requireAuth, requireRole("administrator"), async (req, res) => {
  await noticeService.updateNotice(req.params.id, req.body);
  res.redirect("/notices");
});

router.post("/notices/:id/delete", requireAuth, requireRole("administrator"), async (req, res) => {
  await noticeService.deleteNotice(req.params.id);
  res.redirect("/notices");
});

module.exports = router;
