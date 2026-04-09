class DistributedAccessPackageCache {
  constructor() {
    this.store = new Map();
  }

  set(userId, payload) {
    this.store.set(String(userId), {
      password: payload.password,
      temporaryPassword: payload.temporaryPassword,
      updatedAt: new Date().toISOString()
    });
  }

  get(userId) {
    return this.store.get(String(userId)) || null;
  }
}

module.exports = new DistributedAccessPackageCache();
