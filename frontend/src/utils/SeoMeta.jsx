import { useEffect } from 'react';

/**
 * SeoMeta — injects canonical, OG, Twitter, and structured data into the document head.
 *
 * Use this for static meta (landing page shell). For dynamic route-specific
 * meta, use usePageMeta from utils/usePageMeta.jsx instead.
 *
 * This component ensures index.html always has:
 *  - charset, viewport, base meta
 *  - canonical URL
 *  - Open Graph tags
 *  - Twitter Card tags
 *  - Organization / WebSite JSON-LD structured data
 */

const SITE_NAME = 'BookMe';
const SITE_DESCRIPTION = 'Create beautiful, high-converting landing pages in minutes. BookMe is the all-in-one landing page platform with booking, CRM, payments, and AI-powered features.';
const OG_IMAGE = '/og-image.png';

export default function SeoMeta({ title, description, canonical, image, noindex = false, structuredData, type = 'website' }) {
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} — Landing Page Platform`;
  const fullDescription = description || SITE_DESCRIPTION;
  const canonicalUrl = canonical ? (canonical.startsWith('http') ? canonical : `${baseUrl}${canonical}`) : baseUrl;
  const fullImage = image ? (image.startsWith('http') ? image : `${baseUrl}${image}`) : `${baseUrl}${OG_IMAGE}`;

  useEffect(() => {
    if (typeof document === 'undefined') return;

    // Title
    document.title = fullTitle;

    // Helper
    const upsert = (selector, attr, val) => {
      if (!val) return;
      let el = document.head.querySelector(selector);
      if (!el) { el = document.createElement('meta'); document.head.appendChild(el); }
      el.setAttribute(attr, val);
    };

    const upsertLink = (rel, href) => {
      let el = document.head.querySelector(`link[rel="${rel}"]`);
      if (!el) { el = document.createElement('link'); el.rel = rel; document.head.appendChild(el); }
      el.href = href;
    };

    const upsertJsonLd = (data) => {
      let el = document.head.querySelector('script[data-seo-base]');
      if (!el) { el = document.createElement('script'); el.type = 'application/ld+json'; el.setAttribute('data-seo-base', 'true'); document.head.appendChild(el); }
      el.textContent = JSON.stringify(data);
    };

    // Basic
    upsert('meta[name="description"]', 'content', fullDescription);
    upsert('meta[name="robots"]', 'content', noindex ? 'noindex, nofollow' : 'index, follow');
    upsertLink('canonical', canonicalUrl);

    // OG
    upsert('meta[property="og:title"]', 'content', fullTitle);
    upsert('meta[property="og:description"]', 'content', fullDescription);
    upsert('meta[property="og:url"]', 'content', canonicalUrl);
    upsert('meta[property="og:type"]', 'content', type);
    upsert('meta[property="og:site_name"]', 'content', SITE_NAME);
    upsert('meta[property="og:image"]', 'content', fullImage);

    // Twitter
    upsert('meta[name="twitter:card"]', 'content', image ? 'summary_large_image' : 'summary');
    upsert('meta[name="twitter:title"]', 'content', fullTitle);
    upsert('meta[name="twitter:description"]', 'content', fullDescription);
    upsert('meta[name="twitter:image"]', 'content', fullImage);

    // Structured data
    const sData = structuredData || {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: SITE_NAME,
      url: baseUrl,
      description: SITE_DESCRIPTION,
      sameAs: [],
    };
    upsertJsonLd(sData);
  }, [title, description, canonical, image, noindex, type, fullTitle, fullDescription, canonicalUrl, fullImage, structuredData]);

  return null;
}
