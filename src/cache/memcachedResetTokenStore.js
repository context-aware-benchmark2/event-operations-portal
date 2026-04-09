class MemcachedResetTokenStore {
  constructor() {
    this.store = new Map();
  }

  set(userId, resetToken) {
    this.store.set(String(userId), {
      resetToken,
      updatedAt: new Date().toISOString()
    });
  }

  get(userId) {
    const entry = this.store.get(String(userId));
    return entry ? entry.resetToken : null;
  }

  clear(userId) {
    this.store.delete(String(userId));
  }
}

module.exports = new MemcachedResetTokenStore();
