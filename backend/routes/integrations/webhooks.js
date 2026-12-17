const express = require('express');
const crypto = require('crypto');
const router = express.Router();

// SECURITY: Webhook endpoints must verify signatures.
// Currently these return stubs - in production, wire them to actual webhook handlers
// with HMAC verification using the secret stored per webhook in crm_webhooks table.

// Helper: verify HMAC-SHA256 webhook signature
function verifyWebhookSignature(secret, payload, signature) {
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

// Inbound webhook receiver (from external services like Stripe, Meta, etc.)
// SECURITY: Must verify signature using the service's shared secret
router.post('/webhook/:service', express.raw({ type: 'application/json', limit: '100kb' }), (req, res) => {
  const service = req.params.service;
  const signature = req.headers['x-signature'] || req.headers['x-hub-signature-256'] || '';

  // Look up the webhook's stored secret for this service
  let webhookSecret;
  try {
    const wh = req.app.locals.db.prepare(
      "SELECT secret FROM crm_webhooks WHERE name = ? AND active = 1 LIMIT 1"
    ).get(service);
    webhookSecret = wh?.secret;
  } catch (e) { webhookSecret = null; }

  // Verify signature if secret is configured
  if (webhookSecret) {
    const body = Buffer.isBuffer(req.body) ? req.body : Buffer.from(req.body);
    if (!verifyWebhookSignature(webhookSecret, body, signature)) {
      return res.status(401).json({ error: 'Invalid webhook signature' });
    }
  }

  res.json({ received: true, service });
});

module.exports = router;
