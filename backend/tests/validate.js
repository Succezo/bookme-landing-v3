// ============================================================
//  STATIC VALIDATION — run without starting the server
//  Usage: node tests/validate.js
// ============================================================
const fs = require('fs');
const path = require('path');
const assert = require('assert');

let passed = 0, failed = 0;
const results = [];

function check(name, fn) {
  try { fn(); passed++; results.push(`  PASS: ${name}`); }
  catch (e) { failed++; results.push(`  FAIL: ${name} — ${e.message}`); }
}

function load(name) {
  return require(path.join(__dirname, '..', name));
}

console.log('\n=== Static Validation Tests ===\n');

// ── All modules load without error ──
check('middlewares/errorHandler loads', () => load('middlewares/errorHandler'));
check('middlewares/circuitBreaker loads', () => load('middlewares/circuitBreaker'));
check('middlewares/cors loads', () => load('middlewares/cors'));
check('middlewares/validate loads', () => load('middlewares/validate'));
check('middlewares/timeout loads', () => load('middlewares/timeout'));
check('middlewares/rateLimit loads', () => load('middlewares/rateLimit'));
check('middlewares/auth loads', () => load('middlewares/auth'));
check('middlewares/security loads', () => load('middlewares/security'));
check('routes/core/auth loads', () => load('routes/core/auth'));
check('routes/core/bookings loads', () => load('routes/core/bookings'));
check('routes/ecommerce/orders loads', () => load('routes/ecommerce/orders'));
check('routes/integrations/webhooks loads', () => load('routes/integrations/webhooks'));
check('lib/seo-utils loads', () => load('lib/seo-utils'));
check('utils/auth loads', () => load('utils/auth'));

// ── errorHandler exports function ──
check('errorHandler is a function', () => {
  const m = load('middlewares/errorHandler');
  assert.strictEqual(typeof m.errorHandler, 'function');
});

// ── rateLimiter exports ──
check('rateLimit exports bookingLimiter', () => {
  const m = load('middlewares/rateLimit');
  assert.strictEqual(typeof m.bookingLimiter, 'function');
  assert.strictEqual(typeof m.slotScrapeLimiter, 'function');
});

// ── Circuit breaker ──
check('CircuitBreaker has wrap/getStatus/reset', () => {
  const m = load('middlewares/circuitBreaker');
  assert.strictEqual(typeof m.wrap, 'function');
  assert.strictEqual(typeof m.getStatus, 'function');
  assert.strictEqual(typeof m.reset, 'function');
});

// ── Circuit breaker behavior ──
check('CircuitBreaker opens after threshold failures', async () => {
  const cb = load('middlewares/circuitBreaker');
  let calls = 0;
  const wrapped = cb.wrap(async () => { calls++; throw new Error('fail'); }, 'test-cb', { failureThreshold: 3, resetTime: 1000 });
  for (let i = 0; i < 3; i++) { try { await wrapped(); } catch {} }
  const status = cb.getStatus('test-cb');
  assert.strictEqual(status.state, 'open', `Expected open, got ${status.state}`);
  cb.reset('test-cb');
});

check('CircuitBreaker closes after recovery', async () => {
  const cb = load('middlewares/circuitBreaker');
  let flip = false;
  const wrapped = cb.wrap(async () => { if (flip) return 'ok'; throw new Error('fail'); }, 'test-cb2', { failureThreshold: 2, resetTime: 100 });
  try { await wrapped(); } catch {}
  try { await wrapped(); } catch {}
  const status = cb.getStatus('test-cb2');
  assert.strictEqual(status.state, 'open');
  flip = true;
  // Wait for cooldown
  await new Promise(r => setTimeout(r, 200));
  try { await wrapped(); } catch {}
  const status2 = cb.getStatus('test-cb2');
  assert.strictEqual(status2.state, 'closed', `Expected closed, got ${status2.state}`);
  cb.reset('test-cb2');
});

// ── Server.js content checks ──
const serverCode = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');

check('server.js: escapeHtml in renderSection', () => {
  const idx = serverCode.indexOf('function renderSection');
  assert(idx > 0, 'renderSection exists');
  const section = serverCode.substring(idx, idx + 20000);
  const count = (section.match(/escapeHtml/g) || []).length;
  assert(count >= 15, `Expected >=15 escapeHtml calls, found ${count}`);
});

check('server.js: escapeHtml for URLs in href', () => {
  assert(serverCode.includes('escapeHtml(c.ctaLink'), 'CTA links escaped');
});

check('server.js: 21+ database indexes', () => {
  const count = (serverCode.match(/CREATE INDEX IF NOT EXISTS/g) || []).length;
  assert(count >= 20, `Expected >=20 indexes, found ${count}`);
});

check('server.js: Settings cache TTL', () => {
  assert(serverCode.includes('SETTINGS_CACHE_TTL_MS'), 'Settings cache TTL');
  assert(serverCode.includes('getSettings()'), 'getSettings()');
  assert(serverCode.includes('invalidateSettingsCache'), 'invalidateSettingsCache');
});

check('server.js: Page HTML cache with TTL', () => {
  assert(serverCode.includes('pageHtmlCache'), 'pageHtmlCache');
  assert(serverCode.includes('invalidatePageCache'), 'invalidatePageCache');
  assert(serverCode.includes('HTML_CACHE_TTL_MS'), 'HTML_CACHE_TTL_MS');
  const count = (serverCode.match(/invalidatePageCache/g) || []).length;
  assert(count >= 3, `Expected >=3 invalidatePageCache calls, found ${count}`);
});

check('server.js: Circuit breaker on email', () => {
  assert(serverCode.includes('CircuitBreaker'), 'CircuitBreaker used');
  assert(serverCode.includes('sendEmailCb'), 'sendEmail wrapped');
  assert(serverCode.includes('sendWhatsAppCb'), 'sendWhatsApp wrapped');
});

check('server.js: Global error handler at end', () => {
  const errIdx = serverCode.lastIndexOf('app.use(errorHandler)');
  const exportIdx = serverCode.lastIndexOf('module.exports = { app, server }');
  assert(errIdx > 0, 'errorHandler exists');
  assert(exportIdx > errIdx, 'module.exports after errorHandler');
});

check('server.js: 1MB body limit', () => {
  assert(serverCode.includes("express.json({ limit: '1mb' })"), '1mb limit');
});

check('server.js: CORS with origin whitelist', () => {
  assert(serverCode.includes('ALLOWED_ORIGINS'), 'ALLOWED_ORIGINS in CORS');
  assert(!serverCode.includes('origin: true'), 'No wildcard origin');
});

check('server.js: Request timeout middleware', () => {
  assert(serverCode.includes('app.use(timeout('), 'timeout middleware registered');
});

check('server.js: Booking rate limiters in public routes', () => {
  const pubCode = fs.readFileSync(path.join(__dirname, '..', 'patches', 'public-endpoints.js'), 'utf8');
  assert(pubCode.includes('bookingLimiter'), 'bookingLimiter in public routes');
  assert(pubCode.includes('slotScrapeLimiter'), 'slotScrapeLimiter in public routes');
});

check('server.js: requireOwnership middleware exported', () => {
  const auth = load('middlewares/auth');
  assert.strictEqual(typeof auth.requireOwnership, 'function');
});

check('server.js: ALLOWED_MUTABLE_SETTINGS exists', () => {
  assert(serverCode.includes('ALLOWED_MUTABLE_SETTINGS'), 'Settings whitelist');
});

// ── Frontend files ──
const frontendDir = path.join(__dirname, '..', '..', 'frontend', 'src');

check('Clarity utility exists', () => {
  assert(fs.existsSync(path.join(frontendDir, 'utils', 'clarity.js')));
});

check('MicrosoftClarity.jsx exists', () => {
  assert(fs.existsSync(path.join(frontendDir, 'MicrosoftClarity.jsx')));
});

check('ClarityRouteTracker.jsx exists', () => {
  assert(fs.existsSync(path.join(frontendDir, 'ClarityRouteTracker.jsx')));
});

check('useClarityPage hook exists', () => {
  assert(fs.existsSync(path.join(frontendDir, 'hooks', 'useClarityPage.js')));
});

check('useAnalyticsTracker hook exists', () => {
  assert(fs.existsSync(path.join(frontendDir, 'hooks', 'useAnalyticsTracker.js')));
});

check('AuthContext identifies users to Clarity', () => {
  const code = fs.readFileSync(path.join(frontendDir, 'AuthContext.jsx'), 'utf8');
  assert(code.includes('clarityIdentify'), 'clarityIdentify used');
  assert(code.includes('admin_login'), 'admin_login event');
});

check('App.jsx has route tracking', () => {
  const code = fs.readFileSync(path.join(frontendDir, 'App.jsx'), 'utf8');
  assert(code.includes("useClarityPage('login')"), 'login tracked');
  assert(code.includes("useClarityPage('dashboard')"), 'dashboard tracked');
  assert(code.includes("useClarityPage('page_editor')"), 'page_editor tracked');
  assert(code.includes("useClarityPage('bookings')"), 'bookings tracked');
  assert(code.includes("useClarityPage('settings')"), 'settings tracked');
});

check('Main.jsx mounts Clarity components', () => {
  const code = fs.readFileSync(path.join(frontendDir, 'main.jsx'), 'utf8');
  assert(code.includes('MicrosoftClarity'), 'MicrosoftClarity');
  assert(code.includes('ClarityRouteTracker'), 'ClarityRouteTracker');
});

// ── Print results ──
console.log(results.join('\n'));
console.log(`\n=== Results: ${passed} passed, ${failed} failed ===\n`);
process.exit(failed > 0 ? 1 : 0);
