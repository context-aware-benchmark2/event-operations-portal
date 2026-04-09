class SessionTokenCache {
  constructor() {
    this.store = new Map();
  }

  set(sessionId, sessionToken) {
    this.store.set(String(sessionId), {
      sessionToken,
      updatedAt: new Date().toISOString()
    });
  }

  get(sessionId) {
    const entry = this.store.get(String(sessionId));
    return entry ? entry.sessionToken : null;
  }
}

module.exports = new SessionTokenCache();
