const dbService = require("./dbService");

async function listNotices(role) {
  if (role === "administrator") {
    return dbService.all("SELECT * FROM notices ORDER BY datetime(createdAt) DESC");
  }
  return dbService.all(
    "SELECT * FROM notices WHERE visibility IN ('all','event_coordinator') ORDER BY datetime(createdAt) DESC"
  );
}

async function getNotice(id) {
  return dbService.get("SELECT * FROM notices WHERE id = ?", [id]);
}

async function createNotice(payload, actor) {
  await dbService.run(
    "INSERT INTO notices (title, category, summary, publishedBy, createdAt, visibility, content) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [
      payload.title,
      payload.category,
      payload.summary,
      actor,
      new Date().toISOString(),
      payload.visibility,
      payload.content
    ]
  );
}

async function updateNotice(id, payload) {
  await dbService.run(
    "UPDATE notices SET title = ?, category = ?, summary = ?, visibility = ?, content = ? WHERE id = ?",
    [payload.title, payload.category, payload.summary, payload.visibility, payload.content, id]
  );
}

async function deleteNotice(id) {
  await dbService.run("DELETE FROM notices WHERE id = ?", [id]);
}

module.exports = {
  listNotices,
  getNotice,
  createNotice,
  updateNotice,
  deleteNotice
};
