/**
 * usePageMeta — Dynamic SEO meta tag management for React Router routes.
 *
 * Call usePageMeta({ title, description, ... }) at the top of any page
 * component. It updates document.title, meta tags, canonical URL, OG tags,
 * and structured data for that route.
 *
 * Usage:
 *   usePageMeta({
 *     title: 'My Page',
 *     description: 'Description here',
 *     canonical: '/my-page',
 *     type: 'website', // or 'article', 'service'
 *     image: '/og-image.png',
 *     noindex: false,
 *   });
 */

import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const BASE_URL = (typeof window !== 'undefined'
  ? window.location.origin
  : '') || 'https://yourdomain.com';

const SITE_NAME = 'BookMe';

function setMetaTag(attr, content) {
  if (typeof document === 'undefined') return;
  const tag = document.querySelector(`meta[${attr}="${content}"]`);
  if (tag) {
    tag.setAttribute('content', content);
  } else if (content) {
    const el = document.createElement('meta');
    el.setAttribute(attr, content.startsWith('property="') ? content : attr);
    // handle generic
  }
}

function ensureMeta(property, content) {
  if (typeof document === 'undefined') return;
  if (!content) return;
  let el = document.querySelector(`meta[property="${property}"], meta[name="${property}"]`);
  if (!el) {
    el = document.createElement('meta');
    if (property.startsWith('og:') || property.startsWith('twitter:')) {
      el.setAttribute('property', property);
    } else {
      el.setAttribute('name', property);
    }
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMeta(property) {
  if (typeof document === 'undefined') return;
  const el = document.querySelector(`meta[property="${property}"], meta[name="${property}"]`);
  if (el) el.remove();
}

function setCanonical(url) {
  if (typeof document === 'undefined') return;
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = url;
}

function setJsonLd(data) {
  if (typeof document === 'undefined') return;
  let script = document.querySelector('script[type="application/ld+json"][data-seo-dynamic]');
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-seo-dynamic', 'true');
    document.head.appendChild(script);
  }
  if (data) {
    script.textContent = JSON.stringify(data);
    script.removeAttribute('data-seo-removed');
  } else {
    script.setAttribute('data-seo-removed', 'true');
    script.textContent = '';
  }
}

export default function usePageMeta({
  title,
  description,
  canonical,
  type = 'website',
  image,
  noindex = false,
  structuredData = null,
  author,
  publishedTime,
  modifiedTime,
}) {
  const location = useLocation();
  const pathname = location.pathname;
  const prevTitle = useRef('');
  const robotsSet = useRef(false);

  // Build absolute canonical
  const canonicalUrl = canonical
    ? (canonical.startsWith('http') ? canonical : `${BASE_URL}${canonical}`)
    : `${BASE_URL}${pathname}`;

  useEffect(() => {
    // Title
    const fullTitle = title
      ? `${title} | ${SITE_NAME}`
      : `${SITE_NAME} — Landing Page Platform`;
    if (fullTitle !== prevTitle.current) {
      document.title = fullTitle;
      prevTitle.current = fullTitle;
    }

    // Description
    ensureMeta('description', description || '');

    // Robots
    if (noindex) {
      ensureMeta('robots', 'noindex, nofollow');
      robotsSet.current = true;
    } else if (robotsSet.current) {
      removeMeta('robots');
      robotsSet.current = false;
    }

    // Canonical
    setCanonical(canonicalUrl);

    // Open Graph
    ensureMeta('og:title', title || SITE_NAME);
    ensureMeta('og:description', description || '');
    ensureMeta('og:url', canonicalUrl);
    ensureMeta('og:type', type);
    ensureMeta('og:site_name', SITE_NAME);
    ensureMeta('og:image', image ? (image.startsWith('http') ? image : `${BASE_URL}${image}`) : '');

    // Twitter
    ensureMeta('twitter:card', image ? 'summary_large_image' : 'summary');
    ensureMeta('twitter:title', title || SITE_NAME);
    ensureMeta('twitter:description', description || '');
    ensureMeta('twitter:image', image ? (image.startsWith('http') ? image : `${BASE_URL}${image}`) : '');

    // Author
    if (author) {
      ensureMeta('author', author);
    } else {
      removeMeta('author');
    }

    // Dates
    if (publishedTime) ensureMeta('article:published_time', publishedTime);
    else removeMeta('article:published_time');
    if (modifiedTime) ensureMeta('article:modified_time', modifiedTime);
    else removeMeta('article:modified_time');

    // Structured data
    if (structuredData) {
      setJsonLd(structuredData);
    } else {
      // Default WebSite schema
      setJsonLd({
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_NAME,
        url: BASE_URL,
        description: description || `${SITE_NAME} — Create beautiful landing pages in minutes.`,
      });
    }
  }, [title, description, canonical, canonicalUrl, type, image, noindex, author, publishedTime, modifiedTime, structuredData]);
}
