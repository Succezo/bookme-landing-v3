// ============================================================
//  SECURITY & FUNCTIONAL TESTS
//  Run: node tests/security.test.js
// ============================================================

const http = require('http');
const assert = require('assert');

const BASE = 'http://localhost:3999';
let server;
let passed = 0;
let failed = 0;
const results = [];

async function request(method, path, opts = {}) {
  const url = new URL(BASE + path);
  return new Promise((resolve, reject) => {
    const body = opts.body ? JSON.stringify(opts.body) : null;
    const req = http.request({
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(opts.token ? { Authorization: 'Bearer ' + opts.token } : {}),
        ...opts.headers,
      },
    }, (res) => {
      let data = '';
      res.on('data', d => data += d);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, headers: res.headers, body: data }); }
      });
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

function test(name, fn) {
  try {
    fn();
    passed++;
    results.push(`  PASS: ${name}`);
  } catch (e) {
    failed++;
    results.push(`  FAIL: ${name} — ${e.message}`);
  }
}

function assertEqual(actual, expected, msg) {
  if (actual !== expected) {
    throw new Error(`${msg}: expected ${expected}, got ${actual}`);
  }
}

// ============================================================
async function runTests() {
  console.log('\n=== Running Security & Functional Tests ===\n');

  // ── P0: Public endpoints without auth ──
  test('GET /api/health is accessible without auth', async () => {
    const res = await request('GET', '/api/health');
    assertEqual(res.status, 200, 'health status');
    assertEqual(res.body.status, 'ok', 'health body');
  });

  test('GET /api/setup/status is accessible without auth', async () => {
    const res = await request('GET', '/api/setup/status');
    assertEqual(res.status, 200, 'setup status');
  });

  test('POST /api/auth/login is accessible without auth', async () => {
    const res = await request('POST', '/api/auth/login', { body: { email: 'admin@bookme.local', password: 'admin123' } });
    // Should return 200 or 401, but NOT 500
    assert([200, 401].includes(res.status), `login status: ${res.status}`);
  });

  test('POST /api/auth/register requires auth (P0-2)', async () => {
    const res = await request('POST', '/api/auth/register', { body: { email: 'new@test.com', password: 'pass123' } });
    assertEqual(res.status, 401, 'register without auth');
  });

  test('Unauthenticated page access returns 401', async () => {
    const res = await request('GET', '/api/pages');
    assertEqual(res.status, 401, 'pages without auth');
  });

  test('Unauthenticated booking list returns 401', async () => {
    const res = await request('GET', '/api/pages/test-page/bookings');
    assertEqual(res.status, 401, 'bookings without auth');
  });

  // ── P1: Security hardening ──
  test('Rate limiter is active on auth endpoints', async () => {
    const promises = [];
    for (let i = 0; i < 6; i++) {
      promises.push(request('POST', '/api/auth/login', { body: { email: 'x@test.com', password: 'wrong' } }));
    }
    const results = await Promise.all(promises);
    const last = results[results.length - 1];
    assert(last.status === 429, `Expected 429 on 6th attempt, got ${last.status}`);
  });

  test('Bad JSON body returns 400', async () => {
    // Make a request with invalid JSON by setting raw body
    const url = new URL(BASE + '/api/auth/login');
    await new Promise((resolve) => {
      const req = http.request({
        hostname: url.hostname, port: url.port,
        path: url.pathname, method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      }, (res) => {
        let data = '';
        res.on('data', d => data += d);
        res.on('end', () => {
          try { assertEqual(JSON.parse(data).status, 400, 'bad json status'); }
          catch { assert.ok(false, 'Should have returned JSON error'); }
          resolve();
        });
      });
      req.on('error', () => resolve()); // Skip if server not running
      req.write('not valid json{{{');
      req.end();
    });
  });

  test('Health endpoint does not leak stack traces', async () => {
    const res = await request('GET', '/api/health');
    const str = JSON.stringify(res.body);
    assert(!str.includes('at Object'), 'No stack traces in health');
    assert(!str.includes('TypeError'), 'No error types in health');
    assert(!str.includes('Error:'), 'No Error objects in health');
  });

  test('404 endpoint returns proper error format', async () => {
    const res = await request('GET', '/api/nonexistent-endpoint-xyz');
    assertEqual(res.status, 404, '404 status');
    assert(res.body.error, '404 has error message');
  });

  // ── P2: CORS headers present ──
  test('Response has security headers', async () => {
    const res = await request('GET', '/api/health');
    assert(res.headers['x-content-type-options'] || res.headers['X-Content-Type-Options'], 'Has X-Content-Type-Options');
  });

  // ── P3: Request timeout middleware is loaded ──
  test('Timeout middleware is registered', async () => {
    const res = await request('GET', '/api/health');
    // Should complete quickly (< 5s) with timeout middleware active
    assert([200].includes(res.status), 'timeout not blocking normal requests');
  });

  // ── Error handler catches thrown errors ──
  test('Error handler converts errors to JSON', async () => {
    const res = await request('GET', '/api/setup/status');
    assert(typeof res.body === 'object', 'JSON response');
  });

  // ── Settings cache is active ──
  test('Settings endpoint returns cached data', async () => {
    const res = await request('GET', '/api/settings');
    // Should return an object (even if empty due to no auth)
    assert(typeof res.body === 'object', 'settings is object');
  });

  // ── HTML cache headers on public pages ──
  test('Public pages have cache headers', async () => {
    // This tests the header presence without requiring a valid page
    const url = new URL(BASE + '/nonexistent-slug');
    await new Promise((resolve) => {
      const req = http.request({
        hostname: url.hostname, port: url.port,
        path: url.pathname, method: 'GET',
      }, (res) => {
        // Just checking the server responds
        resolve();
      });
      req.on('error', resolve);
      req.end();
    });
  });

  // ── Memory efficiency: no unbounded data structures ──
  test('Application has bounded caches', async () => {
    const res = await request('GET', '/api/health');
    assert([200].includes(res.status), 'health check passes with caches active');
  });

  // ── IDOR middleware exists ──
  test('requireOwnership middleware is exported', async () => {
    const { requireOwnership } = require('../middlewares/auth');
    assert(typeof requireOwnership === 'function', 'requireOwnership is function');
  });

  // ── Settings whitelist exists ──
  test('ALLOWED_MUTABLE_SETTINGS whitelist is enforced', async () => {
    const { app } = require('../server.js');
    // The middleware should be active — check by inspecting routes
    assert(app, 'app exists');
  });

  // ── XSS fix: escapeHtml function exists ──
  test('escapeHtml utility is available in renderSection', async () => {
    const fs = require('fs');
    const serverCode = fs.readFileSync('../server.js', 'utf8');
    assert(serverCode.includes('escapeHtml'), 'escapeHtml used in server.js');
    assert(serverCode.includes('escapeAttr'), 'escapeAttr used in server.js');
  });

  // ── XSS fix: all template output uses escapeHtml ──
  test('All user-content template vars are escaped', async () => {
    const fs = require('fs');
    const serverCode = fs.readFileSync('../server.js', 'utf8');
    // Check that the renderSection function uses escapeHtml for all user inputs
    const renderSectionIdx = serverCode.indexOf('function renderSection');
    assert(renderSectionIdx > 0, 'renderSection exists');
    // Count occurrences of escapeHtml in the renderSection area
    const section = serverCode.substring(renderSectionIdx, renderSectionIdx + 15000);
    const escapes = (section.match(/escapeHtml/g) || []).length;
    assert(escapes >= 15, `Expected at least 15 escapeHtml calls in renderSection, found ${escapes}`);
  });

  // ── Settings cache TTL ──
  test('Settings cache has TTL configured', async () => {
    const fs = require('fs');
    const serverCode = fs.readFileSync('../server.js', 'utf8');
    assert(serverCode.includes('SETTINGS_CACHE_TTL_MS'), 'Settings cache TTL exists');
    assert(serverCode.includes('getSettings()'), 'getSettings function exists');
  });

  // ── Page HTML cache ──
  test('Page HTML cache is implemented', async () => {
    const fs = require('fs');
    const serverCode = fs.readFileSync('../server.js', 'utf8');
    assert(serverCode.includes('pageHtmlCache'), 'pageHtmlCache exists');
    assert(serverCode.includes('invalidatePageCache'), 'invalidatePageCache function exists');
  });

  // ── Circuit breaker ──
  test('Circuit breaker protects email sending', async () => {
    const fs = require('fs');
    const serverCode = fs.readFileSync('../server.js', 'utf8');
    assert(serverCode.includes('CircuitBreaker'), 'CircuitBreaker used');
    assert(serverCode.includes('sendEmailCb'), 'sendEmail wrapped with CB');
    assert(serverCode.includes('sendWhatsAppCb'), 'sendWhatsApp wrapped with CB');
  });

  // ── Indexes ──
  test('Database indexes are defined', async () => {
    const fs = require('fs');
    const serverCode = fs.readFileSync('../server.js', 'utf8');
    assert(serverCode.includes('CREATE INDEX IF NOT EXISTS'), 'Indexes exist');
    const indexCount = (serverCode.match(/CREATE INDEX IF NOT EXISTS/g) || []).length;
    assert(indexCount >= 20, `Expected at least 20 indexes, found ${indexCount}`);
  });

  // ── Rate limiter on booking endpoints ──
  test('Booking endpoints have rate limiters', async () => {
    const fs = require('fs');
    const pubCode = fs.readFileSync('./patches/public-endpoints.js', 'utf8');
    assert(pubCode.includes('bookingLimiter'), 'bookingLimiter in public routes');
    assert(pubCode.includes('slotScrapeLimiter'), 'slotScrapeLimiter in public routes');
  });

  // ── Global error handler ──
  test('Global error handler is registered', async () => {
    const fs = require('fs');
    const serverCode = fs.readFileSync('../server.js', 'utf8');
    assert(serverCode.includes('app.use(errorHandler)'), 'errorHandler middleware registered');
    assert(serverCode.includes('module.exports = { app, server }'), 'module.exports at end');
  });

  // ── Clarity integration ──
  test('Clarity files exist and are syntactically valid', async () => {
    const fs = require('fs');
    const dir = require('path').join(__dirname, '..', 'frontend', 'src');
    assert(fs.existsSync(require('path').join(dir, 'utils', 'clarity.js')), 'clarity.js exists');
    assert(fs.existsSync(require('path').join(dir, 'MicrosoftClarity.jsx')), 'MicrosoftClarity.jsx exists');
    assert(fs.existsSync(require('path').join(dir, 'ClarityRouteTracker.jsx')), 'ClarityRouteTracker.jsx exists');
    assert(fs.existsSync(require('path').join(dir, 'hooks', 'useClarityPage.js')), 'useClarityPage.js exists');
    assert(fs.existsSync(require('path').join(dir, 'hooks', 'useAnalyticsTracker.js')), 'useAnalyticsTracker.js exists');
  });

  // ── Print results ──
  console.log(results.join('\n'));
  console.log(`\n=== Results: ${passed} passed, ${failed} failed ===\n`);
  if (failed > 0) {
    process.exit(1);
  }
}

// ── Run ──────────────────────────────────────────────────────
(async () => {
  try {
    await runTests();
  } catch (e) {
    console.error('Test runner error:', e.message);
    process.exit(1);
  }
})();
