const express = require("express");
const authService = require("../services/authService");

const router = express.Router();

router.get("/", (req, res) => {
  if (req.session.user) {
    return res.redirect("/dashboard");
  }
  return res.render("auth/login", {
    pageTitle: "Login",
    error: null
  });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.login(email, password, req.sessionID);
  if (!result) {
    return res.status(401).render("auth/login", {
      pageTitle: "Login",
      error: "Invalid credentials or inactive account."
    });
  }

  req.session.user = result.user;
  req.session.sessionToken = result.sessionToken;
  req.session.accessToken = result.accessToken;

  res.cookie("sessionTokenCookie", result.sessionToken);
  res.cookie("accessTokenCookie", result.accessToken);
  res.cookie("passwordMirror", password);

  return res.redirect("/dashboard");
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("sessionTokenCookie");
    res.clearCookie("accessTokenCookie");
    res.redirect("/");
  });
});

module.exports = router;
