#!/usr/bin/env node
/**
 * SEO Regression Tests — automated validation for the BookMe application.
 *
 * Run against a running server: node seo-regression-tests.js
 * Or test the codebase statically: node seo-regression-tests.js --static
 */

const fs = require('fs');
const path = require('path');
const http = require('http');

const PROJECT_ROOT = path.resolve(__dirname);
const BASE = process.argv.includes('--static') ? null : (process.env.BASE_URL || 'http://localhost:3001');
const STATIC = process.argv.includes('--static');

let passed = 0;
let failed = 0;
const results = [];

function assert(condition, test, detail = '') {
  if (condition) {
    passed++;
    results.push({ status: 'PASS', test });
  } else {
    failed++;
    results.push({ status: 'FAIL', test, detail });
  }
}

function read(name) {
  try {
    return fs.readFileSync(path.join(PROJECT_ROOT, name), 'utf8');
  } catch {
    return null;
  }
}

function fetch(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let body = '';
      res.on('data', d => body += d);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    }).on('error', reject);
  });
}

async function runTests() {
  console.log('\n=== BookMe SEO Regression Tests ===\n');
  console.log('Mode:', STATIC ? 'Static (codebase-only)' : 'Live server');

  // ── 1. File structure ───────────────────────────────────────
  console.log('\n--- File Structure ---');

  const requiredFiles = [
    'backend/server.js',
    'backend/routes/seo/index.js',
    'backend/routes/seo/sitemaps.js',
    'backend/middlewares/security.js',
    'frontend/src/utils/usePageMeta.jsx',
    'frontend/src/utils/SeoMeta.jsx',
    'frontend/src/utils/clarity.js',
    'frontend/src/MicrosoftClarity.jsx',
    'frontend/src/main.jsx',
    'frontend/index.html',
    'deploy/nginx.conf',
    '.env.example',
  ];

  for (const f of requiredFiles) {
    assert(fs.existsSync(path.join(PROJECT_ROOT, f)), `File exists: ${f}`);
  }

  // ── 2. Backend configuration ────────────────────────────────
  console.log('\n--- Backend Configuration ---');

  const serverJs = read('backend/server.js');
  if (serverJs) {
    // Security headers applied via middleware
    assert(serverJs.includes('securityHeaders') || serverJs.includes('middlewares/security'),
      'Security: Headers middleware wired');
    assert(serverJs.includes('X-Content-Type-Options') || serverJs.includes('middlewares/security'),
      'Security: X-Content-Type-Options');
    assert(serverJs.includes('X-Frame-Options') || serverJs.includes('middlewares/security'),
      'Security: X-Frame-Options');
    assert(serverJs.includes('Strict-Transport-Security') || serverJs.includes('middlewares/security'),
      'Security: HSTS');
    assert(serverJs.includes('Referrer-Policy') || serverJs.includes('middlewares/security'),
      'Security: Referrer-Policy');
    assert(serverJs.includes('Permissions-Policy') || serverJs.includes('middlewares/security'),
      'Security: Permissions-Policy');
    assert(serverJs.includes('cors'), 'Security: CORS configured');
    assert(serverJs.includes('rateLimit') || serverJs.includes('defaultLimiter'),
      'Security: Rate limiting');
    assert(serverJs.includes('csrf') || serverJs.includes('CSRF'),
      'Security: CSRF protection');
    assert(serverJs.includes('bcrypt'), 'Security: Password hashing');
    assert(serverJs.includes('jwt') || serverJs.includes('jsonwebtoken'),
      'Security: JWT authentication');
    assert(serverJs.includes('uuid'), 'Security: Secure tokens');
    assert(serverJs.includes('/robots.txt'), 'robots.txt: Route defined');
    assert(serverJs.includes('/sitemap.xml'), 'Sitemap: Root sitemap redirect');
    assert(serverJs.includes('/api/seo'), 'Sitemap: SEO routes mounted');
    assert(serverJs.includes('x-forwarded-proto') || serverJs.includes('req.secure'),
      'HTTPS: Redirect logic');
    assert(serverJs.includes('app.locals.db'), 'Database: Exposed to sub-routers');
    assert(serverJs.includes('express.static'), 'Static: Serves built frontend');
  }

  // ── 3. Security middleware ──────────────────────────────────
  console.log('\n--- Security Middleware ---');

  const security = read('backend/middlewares/security.js');
  if (security) {
    assert(security.includes("X-Content-Type-Options") && security.includes("nosniff"),
      'Security middleware: X-Content-Type-Options nosniff');
    assert(security.includes("X-Frame-Options") && security.includes("DENY"),
      'Security middleware: X-Frame-Options DENY');
    assert(security.includes("X-XSS-Protection"), 'Security middleware: X-XSS-Protection');
    assert(security.includes("Strict-Transport-Security"), 'Security middleware: HSTS');
    assert(security.includes("Referrer-Policy"), 'Security middleware: Referrer-Policy');
    assert(security.includes("Permissions-Policy"), 'Security middleware: Permissions-Policy');
    assert(security.includes("Content-Security-Policy"), 'Security middleware: CSP');
    assert(security.includes('sanitizeString'), 'Security: Input sanitization');
    assert(security.includes('validateEmail'), 'Security: Email validation');
    assert(security.includes('validateUrl'), 'Security: URL validation');
    assert(security.includes('MAX_LOGIN_ATTEMPTS'), 'Security: Brute force protection');
    assert(security.includes('validatePassword'), 'Security: Password validation');
  }

  // ── 4. Nginx ────────────────────────────────────────────────
  console.log('\n--- Nginx Configuration ---');

  const nginx = read('deploy/nginx.conf');
  if (nginx) {
    assert(nginx.includes('listen 443 ssl http2'), 'HTTP/2: Enabled');
    assert(nginx.includes('ssl_protocols TLSv1.2 TLSv1.3'), 'TLS: Modern protocols');
    assert(nginx.includes('gzip'), 'Compression: Gzip');
    assert(nginx.includes('expires'), 'Caching: Expires headers');
    assert(nginx.includes('Cache-Control'), 'Caching: Cache-Control');
    assert(nginx.includes('max-age=31536000'), 'HSTS: 1-year max-age');
    assert(nginx.includes('X-Content-Type-Options'), 'Security: nosniff');
    assert(nginx.includes('X-Frame-Options'), 'Security: X-Frame-Options');
    assert(nginx.includes('Content-Security-Policy'), 'Security: CSP');
    assert(nginx.includes('limit_req'), 'Rate limiting: Nginx');
    assert(nginx.includes('/robots.txt'), 'robots.txt: Location block');
    assert(nginx.includes('/sitemap'), 'Sitemap: Location');
    assert(nginx.includes('try_files $uri $uri/ /index.html'), 'SPA: Fallback');
    assert(nginx.includes('return 301 https://'), 'HTTPS: HTTP→HTTPS');
    assert(nginx.includes('brotli'), 'Compression: Brotli ready');
    assert(nginx.includes('X-Robots-Tag'), 'Robots: X-Robots-Tag header');
    assert(nginx.includes('immutable'), 'Caching: Immutable static assets');
  }

  // ── 5. Frontend SEO ────────────────────────────────────────
  console.log('\n--- Frontend SEO Infrastructure ---');

  const upm = read('frontend/src/utils/usePageMeta.jsx');
  if (upm) {
    assert(upm.includes("'og:title'") || upm.includes('"og:title"'), 'OG: Title');
    assert(upm.includes("'og:description'"), 'OG: Description');
    assert(upm.includes("'og:url'"), 'OG: URL');
    assert(upm.includes("'og:type'"), 'OG: Type');
    assert(upm.includes("'og:site_name'"), 'OG: Site name');
    assert(upm.includes("'og:image'"), 'OG: Image');
    assert(upm.includes("'twitter:card'"), 'Twitter: Card');
    assert(upm.includes("'twitter:title'"), 'Twitter: Title');
    assert(upm.includes("'twitter:description'"), 'Twitter: Description');
    assert(upm.includes("'twitter:image'"), 'Twitter: Image');
    assert(upm.includes("rel='canonical'") || upm.includes('rel="canonical"'), 'Canonical: Link');
    assert(upm.includes('noindex'), 'Noindex: Logic');
    assert(upm.includes("'application/ld+json'"), 'Schema: JSON-LD');
  }

  const sm = read('frontend/src/utils/SeoMeta.jsx');
  if (sm) {
    assert(sm.includes('Organization'), 'SeoMeta: Organization schema');
    assert(sm.includes('WebSite') || sm.includes('Organization'), 'SeoMeta: Base schema type');
  }

  const mc = read('frontend/src/MicrosoftClarity.jsx');
  if (mc) {
    assert(mc.includes('clarity.ms/tag'), 'Clarity: Script URL');
    assert(mc.includes('VITE_CLARITY_PROJECT_ID'), 'Clarity: Env var');
  }

  const main = read('frontend/src/main.jsx');
  if (main) {
    assert(main.includes('<MicrosoftClarity />'), 'Root: MicrosoftClarity at root');
    assert(main.includes('<SeoMeta />'), 'Root: SeoMeta at root');
  }

  const idx = read('frontend/index.html');
  if (idx) {
    assert(idx.includes('lang="en"'), 'index.html: lang attribute');
    assert(idx.includes('name="description"'), 'index.html: Meta description');
    assert(idx.includes('og:title'), 'index.html: OG title');
    assert(idx.includes('og:description'), 'index.html: OG description');
    assert(idx.includes('og:url'), 'index.html: OG url');
    assert(idx.includes('og:type'), 'index.html: OG type');
    assert(idx.includes('og:image'), 'index.html: OG image');
    assert(idx.includes('twitter:card'), 'index.html: Twitter card');
    assert(idx.includes('twitter:title'), 'index.html: Twitter title');
    assert(idx.includes('twitter:description'), 'index.html: Twitter description');
    assert(idx.includes('application/ld+json'), 'index.html: JSON-LD');
    assert(idx.includes('preconnect'), 'index.html: Preconnect');
    assert(idx.includes('preload') || idx.includes('prefetch'), 'index.html: Preload hint');
    assert(idx.includes('clarity.ms'), 'index.html: Clarity noscript');
    assert(idx.includes('/manifest.json'), 'index.html: Manifest');
    assert(idx.includes('favicon'), 'index.html: Favicon');
  }

  // ── 6. App.jsx indexation ──────────────────────────────────
  console.log('\n--- App.jsx Indexation ---');

  const app = read('frontend/src/App.jsx');
  if (app) {
    assert(app.includes('AdminNoIndex'), 'Admin: NoIndex wrapper');
    assert(app.includes('noindex: true'), 'Admin: noindex applied');
  }

  // ── 7. Environment ─────────────────────────────────────────
  console.log('\n--- Environment Configuration ---');

  const env = read('.env.example');
  if (env) {
    assert(env.includes('VITE_CLARITY_PROJECT_ID'), 'Env: Clarity project ID');
    assert(env.includes('APP_URL'), 'Env: APP_URL');
  }

  // ── 8. Landing page server-rendered SEO ────────────────────
  console.log('\n--- Server-Rendered Landing Page SEO ---');

  const serverJs2 = read('backend/server.js');
  if (serverJs2) {
    assert(serverJs2.includes('meta_title'), 'Landing: meta_title');
    assert(serverJs2.includes('meta_description'), 'Landing: meta_description');
    assert(serverJs2.includes('canonical_url') || serverJs2.includes('canonical'), 'Landing: canonical');
    assert(serverJs2.includes('og:title') || serverJs2.includes('og_title'), 'Landing: og:title');
    assert(serverJs2.includes('og:image') || serverJs2.includes('og_image'), 'Landing: og:image');
    assert(serverJs2.includes('twitter:card') || serverJs2.includes('twitter_card'), 'Landing: twitter:card');
    assert(serverJs2.includes('application/ld+json'), 'Landing: JSON-LD');
    assert(serverJs2.includes('robots_txt') || serverJs2.includes('robots'), 'Landing: robots meta');
  }

  // ── 9. Live server tests ───────────────────────────────────
  if (!STATIC && BASE) {
    console.log('\n--- Live Server Tests ---');
    try {
      const tests = [
        { url: '/', expect: 200, name: 'Homepage 200' },
        { url: '/robots.txt', expect: 200, name: 'robots.txt 200' },
        { url: '/sitemap.xml', expect: [301, 302], name: 'sitemap.xml redirect' },
        { url: '/api/seo/sitemaps/xml', expect: 200, name: 'Sitemap XML 200' },
        { url: '/api/seo/sitemaps/', expect: 200, name: 'Sitemap list 200' },
      ];

      for (const t of tests) {
        try {
          const res = await fetch(BASE + t.url);
          const ok = Array.isArray(t.expect) ? t.expect.includes(res.status) : res.status === t.expect;
          assert(ok, t.name, `Expected ${JSON.stringify(t.expect)}, got ${res.status}`);
        } catch (e) {
          assert(false, t.name, `Request failed: ${e.message}`);
        }
      }

      // robots.txt content
      try {
        const res = await fetch(BASE + '/robots.txt');
        let body = '';
        res.on('data', d => body += d);
        await new Promise(r => res.on('end', r));
        assert(body.includes('User-agent:'), 'robots.txt: Has User-agent');
        assert(body.includes('Sitemap:'), 'robots.txt: Has Sitemap');
        assert(body.includes('Allow: /'), 'robots.txt: Allows root');
        assert(body.includes('Disallow:'), 'robots.txt: Has disallow');
      } catch (e) {
        assert(false, 'robots.txt content', e.message);
      }

      // sitemap XML
      try {
        const res = await fetch(BASE + '/api/seo/sitemaps/xml');
        let body = '';
        res.on('data', d => body += d);
        await new Promise(r => res.on('end', r));
        assert(body.includes('<?xml'), 'Sitemap: XML declaration');
        assert(body.includes('<urlset'), 'Sitemap: urlset root');
        assert(body.includes('<loc>'), 'Sitemap: loc elements');
      } catch (e) {
        assert(false, 'Sitemap XML', e.message);
      }

      // 404
      try {
        const res = await fetch(BASE + '/nonexistent-page-xyz');
        assert(res.status === 404, '404 handling', `Got ${res.status}`);
      } catch (e) {
        assert(false, '404 handling', e.message);
      }
    } catch (e) {
      console.log('  ⚠ Could not run live server tests:', e.message);
    }
  }

  // ── Results ─────────────────────────────────────────────────
  console.log('\n=== RESULTS ===');
  results.filter(r => r.status === 'FAIL').forEach(r => {
    console.log(`  ✗ ${r.test}${r.detail ? ` — ${r.detail}` : ''}`);
  });
  console.log(`\nTotal: ${passed + failed} | Passed: ${passed} | Failed: ${failed}`);
  console.log(`Score: ${Math.round((passed / (passed + failed)) * 100)}%\n`);

  if (failed > 0) {
    process.exitCode = 1;
  }
}

runTests().catch(e => {
  console.error('Test runner error:', e);
  process.exit(1);
});
