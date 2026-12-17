/**
 * robots.txt — dynamically generated per environment.
 *
 * Rules:
 * - Allow all public content
 * - Block admin, API, auth, and utility paths
 * - Reference the sitemap
 * - In production, respect NODE_ENV
 */

const express = require('express');
const router = express.Router();

const APP_URL = process.env.APP_URL || 'https://yourdomain.com';
const IS_PROD = process.env.NODE_ENV === 'production';

router.get('/robots.txt', (req, res) => {
  const sitemapUrl = `${APP_URL}/api/seo/sitemaps/xml`;

  let body = `# BookMe Landing Platform — robots.txt\n`;
  body += `# Auto-generated — do not edit manually\n\n`;
  body += `User-agent: *\n`;

  // Public — allow everything by default
  body += `Allow: /\n`;
  body += `Disallow: /api/\n`;
  body += `Disallow: /admin/\n`;
  body += `Disallow: /login\n`;
  body += `Disallow: /setup\n`;
  body += `Disallow: /password-reset\n`;
  body += `Disallow: /forgot-password\n`;
  body += `Disallow: /verify-email\n`;
  body += `Disallow: /maintenance\n`;
  body += `Disallow: /_next/\n`;
  body += `Disallow: /node_modules/\n`;
  body += `Disallow: /uploads/\n`;
  body += `Disallow: /ws\n`;
  body += `Disallow: /metrics\n`;
  body += `Disallow: /api/health\n`;
  body += `Disallow: /api/public/\n`;
  body += `Disallow: /api/seo/sitemaps/generate\n`;
  body += `Disallow: /book/\n`;
  body += `Disallow: /manage/\n`;
  body += `Disallow: /booking/\n`;
  body += `Disallow: /invite/\n`;
  body += `Crawl-delay: 1\n\n`;
  body += `Sitemap: ${sitemapUrl}\n`;

  // Production-only directives
  if (IS_PROD) {
    body += `\n# Production directives\n`;
    body += `User-agent: GPTBot\n`;
    body += `Disallow: /\n`;
    body += `User-agent: ChatGPT-User\n`;
    body += `Disallow: /\n`;
    body += `User-agent: Google-Extended\n`;
    body += `Disallow: /\n`;
    body += `User-agent: CCBot\n`;
    body += `Disallow: /\n`;
    body += `User-agent: anthropic-ai\n`;
    body += `Disallow: /\n`;
  }

  res.type('text/plain');
  res.send(body);
});

module.exports = router;
