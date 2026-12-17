function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}
function escapeJson(str) {
  if (!str) return '';
  return String(str).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
}
function buildCanonical(req, seo, page) {
  const appUrl = req.app.locals?.appUrl || process.env.APP_URL;
  if (seo?.canonical_url) return ensureHttps(seo.canonical_url);
  if (appUrl) return ensureHttps(`${appUrl}/${page.slug}`);
  return ensureHttps(`${req.protocol}://${req.get('host')}/${page.slug}`);
}
function ensureHttps(url) {
  if (!url) return url;
  return url.replace(/^http:\/\//, 'https://');
}
function buildTitle(seo, page) {
  return escapeHtml(seo?.meta_title || page.title || 'BookMe');
}
function buildDescription(seo, page) {
  const desc = seo?.meta_description || '';
  if (!desc) return escapeHtml((page.title || 'BookMe').substring(0, 160));
  return escapeHtml(desc.substring(0, 160));
}
function buildRobots(seo, isPublished) {
  if (!isPublished) return 'noindex,nofollow';
  return seo?.robots_txt || 'index,follow';
}
function buildOgTags(req, seo, page) {
  const appUrl = req.app.locals?.appUrl || process.env.APP_URL;
  const url = ensureHttps(seo?.canonical_url || (appUrl ? `${appUrl}/${page.slug}` : `${req.protocol}://${req.get('host')}/${page.slug}`));
  return { url, title: escapeHtml(seo?.meta_title || page.title || 'BookMe'), description: escapeHtml(seo?.meta_description || ''), image: ensureHttps(seo?.og_image || ''), type: 'website', siteName: escapeHtml(process.env.APP_NAME || 'BookMe') };
}
function buildTwitterTags(og) {
  return { card: 'summary_large_image', title: og.title, description: og.description, image: og.image };
}
function buildOrganizationSchema(appUrl) {
  const url = ensureHttps(appUrl || 'https://localhost:3001');
  return { "@context": "https://schema.org", "@type": "Organization", "name": process.env.APP_NAME || 'BookMe', "url": url, "logo": url + "/logo.png" };
}
function buildWebSiteSchema(appUrl) {
  const url = ensureHttps(appUrl || 'https://localhost:3001');
  return { "@context": "https://schema.org", "@type": "WebSite", "name": process.env.APP_NAME || 'BookMe', "url": url, "potentialAction": { "@type": "SearchAction", "target": url + "/search?q={search_term_string}", "query-input": "required name=search_term_string" } };
}
function buildBreadcrumbSchema(req, page) {
  const appUrl = req.app.locals?.appUrl || process.env.APP_URL;
  const baseUrl = ensureHttps(appUrl || `${req.protocol}://${req.get('host')}`);
  return { "@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{ "@type": "ListItem", "position": 1, "name": "Home", "item": baseUrl }, { "@type": "ListItem", "position": 2, "name": page.title || 'Page', "item": baseUrl + '/' + page.slug }] };
}
function buildFaqSchema(faqs) {
  if (!faqs || !Array.isArray(faqs) || faqs.length === 0) return null;
  return { "@context": "https://schema.org", "@type": "FAQPage", "mainEntity": faqs.map(f => ({ "@type": "Question", "name": escapeJson(f.question || ''), "acceptedAnswer": { "@type": "Answer", "text": escapeJson(f.answer || '') } })) };
}
function isValidRobots(robots) {
  if (!robots) return false;
  const allowed = ['index','noindex','follow','nofollow','none','noarchive','nosnippet','notranslate','noimageindex'];
  return robots.split(',').map(s => s.trim().toLowerCase()).every(p => allowed.includes(p));
}
function sanitizeSlug(slug) {
  if (!slug) return '';
  return slug.toLowerCase().replace(/[^a-z0-9\-]/g, '-').replace(/^-+|-+$/g, '').replace(/-+/g, '-').substring(0, 100);
}
function isValidSlug(slug) {
  if (!slug) return false;
  return /^[a-z0-9]([a-z0-9\-]*[a-z0-9])?$/.test(slug) && slug.length <= 100;
}
module.exports = { escapeHtml, escapeJson, buildCanonical, ensureHttps, buildTitle, buildDescription, buildRobots, buildOgTags, buildTwitterTags, buildOrganizationSchema, buildWebSiteSchema, buildBreadcrumbSchema, buildFaqSchema, isValidRobots, sanitizeSlug, isValidSlug };
