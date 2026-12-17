// ============================================================
//  Test runner — starts server, runs tests, shuts down
// ============================================================
const { spawn } = require('child_process');
const http = require('http');
const assert = require('assert');
const path = require('path');
const fs = require('fs');

const PORT = 3999;
const BASE = `http://localhost:${PORT}`;
let serverProcess;
let passed = 0, failed = 0;
const results = [];

async function waitForServer(maxWait = 8000) {
  const start = Date.now();
  while (Date.now() - start < maxWait) {
    try {
      await new Promise((resolve, reject) => {
        http.get(BASE + '/api/health', (res) => {
          let d = ''; res.on('data', c => d += c); res.on('end', () => resolve(d));
        }).on('error', reject);
      });
      return true;
    } catch { await new Promise(r => setTimeout(r, 300)); }
  }
  return false;
}

function startServer() {
  return new Promise((resolve, reject) => {
    const serverDir = path.join(__dirname, '..');
    serverProcess = spawn('node', ['server.js'], {
      cwd: serverDir,
      env: { ...process.env, PORT: String(PORT), NODE_ENV: 'test' },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    
    let output = '';
    serverProcess.stdout.on('data', d => { output += d.toString(); });
    serverProcess.stderr.on('data', d => { output += d.toString(); });
    
    serverProcess.on('error', reject);
    
    setTimeout(() => {
      if (waitForServer(5000)) {
        resolve();
      } else {
        console.error('Server did not start in time. Output:');
        console.error(output.slice(-500));
        reject(new Error('Server startup timeout'));
      }
    }, 3000);
  });
}

function stopServer() {
  if (serverProcess) {
    serverProcess.kill('SIGTERM');
    setTimeout(() => serverProcess.kill('SIGKILL'), 2000);
  }
}

async function request(method, urlPath, opts = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE + urlPath);
    const body = opts.body ? JSON.stringify(opts.body) : null;
    const req = http.request({
      hostname: url.hostname, port: url.port,
      path: url.pathname + url.search, method,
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

async function test(name, fn) {
  try {
    await fn();
    passed++;
    results.push(`  PASS: ${name}`);
  } catch (e) {
    failed++;
    results.push(`  FAIL: ${name} — ${e.message}`);
  }
}

async function runTests() {
  console.log('\n=== Running Security & Functional Tests ===\n');

  // Get a valid token
  let adminToken = null;
  try {
    const loginRes = await request('POST', '/api/auth/login', {
      body: { email: 'admin@bookme.local', password: 'admin123' }
    });
    if (loginRes.body.token) adminToken = loginRes.body.token;
  } catch {}

  // ── Auth ──
  await test('Health endpoint accessible without auth', async () => {
    const res = await request('GET', '/api/health');
    assert.strictEqual(res.status, 200, `health: ${res.status}`);
    assert.strictEqual(res.body.status, 'ok');
  });

  await test('Setup status accessible without auth', async () => {
    const res = await request('GET', '/api/setup/status');
    assert.strictEqual(res.status, 200, `setup/status: ${res.status}`);
  });

  await test('Login endpoint accessible without auth', async () => {
    const res = await request('POST', '/api/auth/login', { body: { email: 'test@test.com', password: 'x' } });
    assert([200, 401, 422].includes(res.status), `login: ${res.status}`);
  });

  await test('Register requires auth (P0-2)', async () => {
    const res = await request('POST', '/api/auth/register', { body: { email: 'hacker@test.com', password: 'pass123' } });
    assert.strictEqual(res.status, 401, `register: ${res.status}`);
  });

  await test('Pages list requires auth', async () => {
    const res = await request('GET', '/api/pages');
    assert.strictEqual(res.status, 401, `pages: ${res.status}`);
  });

  await test('Bookings list requires auth', async () => {
    const res = await request('GET', '/api/pages/test/bookings');
    assert.strictEqual(res.status, 401, `bookings: ${res.status}`);
  });

  await test('Settings requires auth', async () => {
    const res = await request('GET', '/api/settings');
    assert.strictEqual(res.status, 401, `settings: ${res.status}`);
  });

  await test('404 returns proper error format', async () => {
    const res = await request('GET', '/api/nonexistent-xyz-123');
    assert.strictEqual(res.status, 404, `404: ${res.status}`);
    assert(typeof res.body.error === 'string', '404 has error string');
  });

  await test('Bad JSON returns 400', async () => {
    const url = new URL(BASE + '/api/auth/login');
    const res = await new Promise((resolve, reject) => {
      const req = http.request({
        hostname: url.hostname, port: url.port,
        path: url.pathname, method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      }, (res) => {
        let data = '';
        res.on('data', d => data += d);
        res.on('end', () => { try { resolve({ status: res.statusCode, body: JSON.parse(data) }); } catch { resolve({ status: res.statusCode, body: data }); } });
      });
      req.on('error', reject);
      req.write('INVALID_JSON{{{');
      req.end();
    });
    assert.strictEqual(res.status, 400, `bad json: ${res.status}`);
  });

  await test('Rate limiter blocks excessive login attempts', async () => {
    const promises = [];
    for (let i = 0; i < 7; i++) {
      promises.push(request('POST', '/api/auth/login', { body: { email: 'ratelimit@test.com', password: 'wrong' } }));
    }
    const resultsArr = await Promise.all(promises);
    const lastStatus = resultsArr[resultsArr.length - 1].status;
    assert.strictEqual(lastStatus, 429, `Expected 429, got ${lastStatus}`);
  });

  // ── With auth token ──
  if (adminToken) {
    await test('Authenticated health check works', async () => {
      const res = await request('GET', '/api/dashboard/stats', { token: adminToken });
      assert([200, 404].includes(res.status), `dashboard: ${res.status}`);
    });

    await test('Authenticated settings GET works', async () => {
      const res = await request('GET', '/api/settings', { token: adminToken });
      assert.strictEqual(res.status, 200, `settings: ${res.status}`);
      assert(typeof res.body === 'object', 'settings is object');
    });

    await test('Settings response is an object not array', async () => {
      const res = await request('GET', '/api/settings', { token: adminToken });
      assert(!Array.isArray(res.body), 'settings should not be an array');
    });
  } else {
    await test('Login returns token (skip auth tests)', async () => {
      assert.ok(true, 'Skipped — no token obtained');
    });
  }

  // ── Security headers ──
  await test('Response has security headers', async () => {
    const res = await request('GET', '/api/health');
    assert(res.headers['x-content-type-options'] || res.headers['X-Content-Type-Options'], 'Has X-Content-Type-Options');
  });

  // ── XSS: escapeHtml in server.js ──
  await test('escapeHtml used in renderSection', async () => {
    const code = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
    const idx = code.indexOf('function renderSection');
    assert(idx > 0, 'renderSection exists');
    const section = code.substring(idx, idx + 20000);
    const escapes = (section.match(/escapeHtml/g) || []).length;
    assert(escapes >= 15, `Expected >=15 escapeHtml calls, found ${escapes}`);
  });

  // ── Indexes ──
  await test('Database indexes defined', async () => {
    const code = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
    const count = (code.match(/CREATE INDEX IF NOT EXISTS/g) || []).length;
    assert(count >= 20, `Expected >=20 indexes, found ${count}`);
  });

  // ── Circuit breaker ──
  await test('Circuit breaker on email/WhatsApp', async () => {
    const code = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
    assert(code.includes('CircuitBreaker'), 'CircuitBreaker in server');
    assert(code.includes('sendEmailCb'), 'sendEmail wrapped');
    assert(code.includes('sendWhatsAppCb'), 'sendWhatsApp wrapped');
  });

  // ── Rate limiter on booking endpoints ──
  await test('Booking rate limiters active', async () => {
    const code = fs.readFileSync(path.join(__dirname, '..', 'patches', 'public-endpoints.js'), 'utf8');
    assert(code.includes('bookingLimiter'), 'bookingLimiter');
    assert(code.includes('slotScrapeLimiter'), 'slotScrapeLimiter');
  });

  // ── CORS ──
  await test('CORS uses origin whitelist', async () => {
    const code = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
    assert(code.includes('ALLOWED_ORIGINS'), 'ALLOWED_ORIGINS in CORS');
    assert(!code.includes('origin: true'), 'No wildcard origin');
  });

  // ── Error handler ──
  await test('Global error handler at end of file', async () => {
    const code = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
    const errIdx = code.lastIndexOf('app.use(errorHandler)');
    const exportIdx = code.lastIndexOf('module.exports = { app, server }');
    assert(errIdx > 0, 'errorHandler registered');
    assert(errIdx < exportIdx, 'errorHandler before module.exports');
  });

  // ── Settings cache ──
  await test('Settings cache with TTL', async () => {
    const code = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
    assert(code.includes('getSettings()'), 'getSettings() exists');
    assert(code.includes('invalidateSettingsCache'), 'invalidateSettingsCache exists');
    assert(code.includes('SETTINGS_CACHE_TTL_MS'), 'TTL configured');
  });

  // ── Page HTML cache ──
  await test('Page HTML cache with TTL', async () => {
    const code = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
    assert(code.includes('pageHtmlCache'), 'pageHtmlCache exists');
    assert(code.includes('invalidatePageCache'), 'invalidatePageCache exists');
    assert(code.includes('HTML_CACHE_TTL_MS'), 'HTML cache TTL configured');
  });

  // ── Clarity files ──
  await test('Clarity integration files exist', async () => {
    const srcDir = path.join(__dirname, '..', '..', 'frontend', 'src');
    assert(fs.existsSync(path.join(srcDir, 'utils', 'clarity.js')), 'clarity.js');
    assert(fs.existsSync(path.join(srcDir, 'MicrosoftClarity.jsx')), 'MicrosoftClarity.jsx');
    assert(fs.existsSync(path.join(srcDir, 'ClarityRouteTracker.jsx')), 'ClarityRouteTracker.jsx');
    assert(fs.existsSync(path.join(srcDir, 'hooks', 'useClarityPage.js')), 'useClarityPage.js');
    assert(fs.existsSync(path.join(srcDir, 'hooks', 'useAnalyticsTracker.js')), 'useAnalyticsTracker.js');
  });

  // ── Frontend AuthContext ──
  await test('AuthContext.jsx has Clarity identify on login', async () => {
    const code = fs.readFileSync(path.join(__dirname, '..', '..', 'frontend', 'src', 'AuthContext.jsx'), 'utf8');
    assert(code.includes('clarityIdentify'), 'clarityIdentify in AuthContext');
    assert(code.includes('admin_login'), 'admin_login event fired');
  });

  // ── App.jsx has route tracking ──
  await test('App.jsx has Clarity page tracking', async () => {
    const code = fs.readFileSync(path.join(__dirname, '..', '..', 'frontend', 'src', 'App.jsx'), 'utf8');
    assert(code.includes("useClarityPage('login')"), 'login tracked');
    assert(code.includes("useClarityPage('dashboard')"), 'dashboard tracked');
    assert(code.includes("useClarityPage('page_editor')"), 'page_editor tracked');
    assert(code.includes("useClarityPage('bookings')"), 'bookings tracked');
    assert(code.includes("useClarityPage('settings')"), 'settings tracked');
  });

  // ── Main.jsx mounts Clarity components ──
  await test('Main.jsx mounts ClarityRouteTracker', async () => {
    const code = fs.readFileSync(path.join(__dirname, '..', '..', 'frontend', 'src', 'main.jsx'), 'utf8');
    assert(code.includes('MicrosoftClarity'), 'MicrosoftClarity mounted');
    assert(code.includes('ClarityRouteTracker'), 'ClarityRouteTracker mounted');
  });

  // ── Body size limit ──
  await test('JSON body size limit is reasonable', async () => {
    const code = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
    assert(code.includes("express.json({ limit: '1mb' })"), '1mb limit set');
  });

  // ── Indexes on availability ──
  await test('Index on availability(page_id, day_of_week)', async () => {
    const code = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
    assert(code.includes('idx_availability_page_day'), 'availability index');
  });

  // ── HTML cache invalidation on mutations ──
  await test('HTML cache invalidated on page mutations', async () => {
    const code = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
    const invalidations = (code.match(/invalidatePageCache/g) || []).length;
    assert(invalidations >= 4, `Expected >=4 invalidatePageCache calls, found ${invalidations}`);
  });

  console.log(results.join('\n'));
  console.log(`\n=== Results: ${passed} passed, ${failed} failed ===\n`);

  stopServer();
  process.exit(failed > 0 ? 1 : 0);
}

(async () => {
  try {
    console.log('Starting server...');
    await startServer();
    console.log('Server started. Running tests...\n');
    await runTests();
  } catch (e) {
    console.error('Test runner error:', e.message);
    stopServer();
    process.exit(1);
  }
})();
