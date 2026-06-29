/**
 * Simple hash-based SPA router for DRS-BUTH
 */
class Router {
  constructor() {
    this.routes = {};
    this.currentRoute = null;
    this.beforeEach = null;
    window.addEventListener('hashchange', () => this.resolve());
  }

  on(path, handler) {
    this.routes[path] = handler;
    return this;
  }

  guard(fn) {
    this.beforeEach = fn;
    return this;
  }

  navigate(path) {
    window.location.hash = path;
  }

  getParams() {
    const hash = window.location.hash.slice(1) || '/';
    const parts = hash.split('/').filter(Boolean);
    return parts;
  }

  getCurrentPath() {
    return window.location.hash.slice(1) || '/';
  }

  async resolve() {
    const hash = window.location.hash.slice(1) || '/';
    
    // Check guard
    if (this.beforeEach) {
      const canProceed = await this.beforeEach(hash);
      if (!canProceed) return;
    }

    // Match routes - support dynamic segments like /patient/:id
    let matched = false;
    for (const [pattern, handler] of Object.entries(this.routes)) {
      const params = this.matchRoute(pattern, hash);
      if (params !== null) {
        this.currentRoute = pattern;
        await handler(params);
        matched = true;
        break;
      }
    }

    if (!matched && this.routes['*']) {
      await this.routes['*']({});
    }
  }

  matchRoute(pattern, hash) {
    const patternParts = pattern.split('/').filter(Boolean);
    const hashParts = hash.split('/').filter(Boolean);

    if (patternParts.length !== hashParts.length) return null;

    const params = {};
    for (let i = 0; i < patternParts.length; i++) {
      if (patternParts[i].startsWith(':')) {
        params[patternParts[i].slice(1)] = hashParts[i];
      } else if (patternParts[i] !== hashParts[i]) {
        return null;
      }
    }
    return params;
  }

  start() {
    this.resolve();
  }
}

export const router = new Router();
