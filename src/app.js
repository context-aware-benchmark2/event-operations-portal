const path = require("path");
const express = require("express");
const session = require("express-session");
const cookieParser = require("cookie-parser");
const sessionConfig = require("./config/session");
const { connectRedis, disconnectRedis } = require("./config/redis");
const { initializeSchema } = require("./db/schema");
const { seedData } = require("./db/seed");

const authRoutes = require("./routes/authRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const noticeRoutes = require("./routes/noticeRoutes");
const adminRoutes = require("./routes/adminRoutes");
const integrationRoutes = require("./routes/integrationRoutes");

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(
  session({
    name: sessionConfig.cookieName,
    secret: sessionConfig.secret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: sessionConfig.maxAge
    }
  })
);
app.use(express.static(path.join(__dirname, "public")));

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.accessToken = req.session.accessToken || "";
  res.locals.sessionToken = req.session.sessionToken || "";
  next();
});

app.use("/", authRoutes);
app.use("/", dashboardRoutes);
app.use("/", noticeRoutes);
app.use("/", adminRoutes);
app.use("/", integrationRoutes);

app.use((req, res) => {
  res.status(404).render("dashboard/not-found", {
    pageTitle: "Not Found",
    user: req.session.user || null
  });
});

initializeSchema()
  .then(() => seedData())
  .catch((error) => {
    console.error("startup_error", error.message);
  });

connectRedis().catch((error) => {
  console.error("redis_startup_error", error.message);
});

process.on("SIGINT", async () => {
  await disconnectRedis();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await disconnectRedis();
  process.exit(0);
});

module.exports = app;
