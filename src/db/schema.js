const db = require("../config/database");

function initializeSchema() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run(
        `CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          fullName TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          role TEXT NOT NULL,
          password TEXT NOT NULL,
          temporaryPassword TEXT,
          accessToken TEXT,
          resetToken TEXT,
          active INTEGER NOT NULL DEFAULT 1,
          createdAt TEXT NOT NULL,
          region TEXT NOT NULL,
          lastSessionToken TEXT
        )`
      );

      db.run(
        `CREATE TABLE IF NOT EXISTS notices (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          category TEXT NOT NULL,
          summary TEXT NOT NULL,
          publishedBy TEXT NOT NULL,
          createdAt TEXT NOT NULL,
          visibility TEXT NOT NULL,
          content TEXT NOT NULL
        )`
      );

      db.run(
        `CREATE TABLE IF NOT EXISTS integrations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          userId INTEGER NOT NULL,
          apiToken TEXT NOT NULL,
          status TEXT NOT NULL,
          lastValidatedAt TEXT,
          updatedAt TEXT NOT NULL,
          FOREIGN KEY (userId) REFERENCES users(id)
        )`
      );

      db.run(
        `CREATE TABLE IF NOT EXISTS sessions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          userId INTEGER NOT NULL,
          sessionToken TEXT NOT NULL,
          accessToken TEXT NOT NULL,
          createdAt TEXT NOT NULL,
          lastCheckedAt TEXT NOT NULL,
          FOREIGN KEY (userId) REFERENCES users(id)
        )`,
        (error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        }
      );
    });
  });
}

module.exports = { initializeSchema };
