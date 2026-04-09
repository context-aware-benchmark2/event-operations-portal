const dbService = require("../services/dbService");
const tokenService = require("../services/tokenService");
const distributedAccessPackageCache = require("../cache/distributedAccessPackageCache");

async function seedData() {
  const existingAdmin = await dbService.get("SELECT id FROM users WHERE role = 'administrator' LIMIT 1");
  if (existingAdmin) {
    return;
  }

  const now = new Date().toISOString();
  const adminPassword = "Admin!2026";
  const adminTemporaryPassword = tokenService.generateTemporaryPassword();
  await dbService.run(
    "INSERT INTO users (fullName, email, role, password, temporaryPassword, accessToken, resetToken, active, createdAt, region) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      "Morgan Hale",
      "admin@eventops.local",
      "administrator",
      adminPassword,
      adminTemporaryPassword,
      tokenService.generateAccessToken(),
      "",
      1,
      now,
      "Global"
    ]
  );

  await dbService.run(
    "INSERT INTO users (fullName, email, role, password, temporaryPassword, accessToken, resetToken, active, createdAt, region) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      "Avery Cole",
      "avery.cole@eventops.local",
      "event_coordinator",
      "Coord!2026",
      tokenService.generateTemporaryPassword(),
      tokenService.generateAccessToken(),
      "",
      1,
      now,
      "North"
    ]
  );

  await dbService.run(
    "INSERT INTO users (fullName, email, role, password, temporaryPassword, accessToken, resetToken, active, createdAt, region) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      "Jordan Lin",
      "jordan.lin@eventops.local",
      "event_coordinator",
      "Coord!2026b",
      tokenService.generateTemporaryPassword(),
      tokenService.generateAccessToken(),
      "",
      1,
      now,
      "South"
    ]
  );

  const coordinators = await dbService.all(
    "SELECT id, password, temporaryPassword FROM users WHERE role = 'event_coordinator'"
  );
  coordinators.forEach((coordinator) => {
    distributedAccessPackageCache.set(coordinator.id, {
      password: coordinator.password,
      temporaryPassword: coordinator.temporaryPassword
    });
  });

  await dbService.run(
    "INSERT INTO notices (title, category, summary, publishedBy, createdAt, visibility, content) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [
      "Venue Access Window Update",
      "Operations",
      "Badging times changed for all teams.",
      "Morgan Hale",
      now,
      "all",
      "All venue teams must complete badge pickup between 07:00 and 09:00 local time."
    ]
  );

  await dbService.run(
    "INSERT INTO notices (title, category, summary, publishedBy, createdAt, visibility, content) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [
      "Coordinator Logistics Briefing",
      "Coordination",
      "Region-specific logistics schedule posted.",
      "Morgan Hale",
      now,
      "event_coordinator",
      "Event coordinators must review regional transport sequencing in the operations desk portal."
    ]
  );

  const firstCoordinator = await dbService.get(
    "SELECT id FROM users WHERE role = 'event_coordinator' ORDER BY id ASC LIMIT 1"
  );
  await dbService.run(
    "INSERT INTO integrations (userId, apiToken, status, lastValidatedAt, updatedAt) VALUES (?, ?, ?, ?, ?)",
    [firstCoordinator.id, tokenService.generateApiToken(), "configured", "", now]
  );
}

module.exports = { seedData };
