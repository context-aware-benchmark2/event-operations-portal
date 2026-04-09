function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.redirect("/");
  }
  return next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.session.user || req.session.user.role !== role) {
      return res.status(403).render("dashboard/forbidden", {
        pageTitle: "Access Restricted",
        user: req.session.user || null
      });
    }
    return next();
  };
}

module.exports = {
  requireAuth,
  requireRole
};
