/**
 * SEO — Sitemaps & Robots.txt routes
 *
 * Mount these at /api/seo in the main server:
 *   const seoRoutes = require('./routes/seo');
 *   app.use('/api/seo', seoRoutes);
 *
 * Requires: app.locals.db (better-sqlite3 Database)
 *           app.locals.appUrl (optional, falls back to APP_URL env or host)
 */

const express = require('express');
const router = express.Router();

// ------------------------------------------------------------------
// robots.txt
// ------------------------------------------------------------------

router.get('/robots.txt', (req, res) => {
  const appUrl = req.app.locals?.appUrl || process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
  const isProd = process.env.NODE_ENV === 'production';

  let body = '# BookMe Landing Platform — robots.txt\n';
  body += '# Auto-generated — do not edit manually\n\n';
  body += 'User-agent: *\n';
  body += 'Allow: /\n';
  body += 'Disallow: /api/\n';
  body += 'Disallow: /admin/\n';
  body += 'Disallow: /login\n';
  body += 'Disallow: /setup\n';
  body += 'Disallow: /password-reset\n';
  body += 'Disallow: /forgot-password\n';
  body += 'Disallow: /verify-email\n';
  body += 'Disallow: /maintenance\n';
  body += 'Disallow: /uploads/\n';
  body += 'Disallow: /ws\n';
  body += 'Disallow: /metrics\n';
  body += 'Disallow: /api/health\n';
  body += 'Disallow: /api/public/\n';
  body += 'Disallow: /api/seo/sitemaps/generate\n';
  body += 'Disallow: /book/\n';
  body += 'Disallow: /manage/\n';
  body += 'Disallow: /booking/\n';
  body += 'Disallow: /invite/\n';
  body += 'Crawl-delay: 1\n\n';
  body += `Sitemap: ${appUrl}/api/seo/sitemaps/xml\n`;

  if (isProd) {
    body += '\n# AI crawler blocklist (production only)\n';
    body += 'User-agent: GPTBot\nDisallow: /\n';
    body += 'User-agent: ChatGPT-User\nDisallow: /\n';
    body += 'User-agent: Google-Extended\nDisallow: /\n';
    body += 'User-agent: CCBot\nDisallow: /\n';
    body += 'User-agent: anthropic-ai\nDisallow: /\n';
  }

  res.type('text/plain');
  res.send(body);
});

// ------------------------------------------------------------------
// Sitemap XML
// ------------------------------------------------------------------

let sitemapCache = null;
let sitemapCacheTime = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;

function buildSitemap(db, appUrl) {
  const pages = db.prepare(`
    SELECT id, slug, title, updated_at, created_at, is_published
    FROM pages
    WHERE is_published = 1 AND slug IS NOT NULL AND slug != ''
    ORDER BY created_at DESC
  `).all();

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

  // Homepage
  xml += `  <url>\n`;
  xml += `    <loc>${appUrl}/</loc>\n`;
  xml += `    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>\n`;
  xml += `    <changefreq>weekly</changefreq>\n`;
  xml += `    <priority>1.0</priority>\n`;
  xml += `  </url>\n`;

  for (const page of pages) {
    const loc = `${appUrl}/${encodeURIComponent(page.slug)}`;
    const lastmod = (page.updated_at || page.created_at || new Date().toISOString()).split('T')[0];
    xml += `  <url>\n`;
    xml += `    <loc>${loc}</loc>\n`;
    xml += `    <lastmod>${lastmod}</lastmod>\n`;
    xml += `    <changefreq>weekly</changefreq>\n`;
    xml += `    <priority>0.8</priority>\n`;
    xml += `  </url>\n`;
  }

  xml += `</urlset>`;
  return xml;
}

// GET /api/seo/sitemaps/xml — public sitemap
router.get('/sitemaps/xml', (req, res) => {
  try {
    const appUrl = req.app.locals?.appUrl || process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const now = Date.now();

    if (!sitemapCache || (now - sitemapCacheTime) > CACHE_TTL_MS) {
      const db = req.app.locals?.db;
      if (!db) {
        return res.status(500).type('application/xml')
          .send('<?xml version="1.0" encoding="UTF-8"?><error>Database not available</error>');
      }
      sitemapCache = buildSitemap(db, appUrl);
      sitemapCacheTime = now;
    }

    res.type('application/xml');
    res.set('Cache-Control', 'public, max-age=300');
    res.send(sitemapCache);
  } catch (e) {
    console.error('[Sitemap] Error:', e.message);
    res.status(500).type('application/xml')
      .send('<?xml version="1.0" encoding="UTF-8"?><error>Failed to generate sitemap</error>');
  }
});

// GET /api/seo/sitemaps/ — list (admin)
router.get('/sitemaps', (req, res) => {
  res.json({
    sitemaps: [{
      url: '/api/seo/sitemaps/xml',
      type: 'sitemap',
      lastGenerated: sitemapCacheTime ? new Date(sitemapCacheTime).toISOString() : null
    }]
  });
});

// POST /api/seo/sitemaps/generate — force regenerate (admin)
router.post('/sitemaps/generate', (req, res) => {
  try {
    const db = req.app.locals?.db;
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const appUrl = req.app.locals?.appUrl || process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    sitemapCache = buildSitemap(db, appUrl);
    sitemapCacheTime = Date.now();
    res.json({ generated: true, url: `${appUrl}/api/seo/sitemaps/xml` });
  } catch (e) {
    console.error('[Sitemap] Generate error:', e.message);
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
