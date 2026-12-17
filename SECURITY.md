# Security Best Practices & Hardening Guide

> Keep your BookMe Landing Platform secure and protected.

---

## 🔒 Default Security Features

Your platform ships with these protections enabled by default:

| Feature | Status | Description |
|---------|--------|-------------|
| **JWT Authentication** | ✅ Active | Secure token-based login |
| **Password Hashing** | ✅ bcrypt | Industry-standard encryption |
| **HTTP-only Cookies** | ✅ Active | Prevents XSS token theft |
| **CSRF Protection** | ✅ Active | Cross-site request forgery prevention |
| **Rate Limiting** | ✅ Active | Per-IP and per-user limits |
| **XSS Sanitization** | ✅ Active | All user inputs sanitized |
| **SQL Injection Protection** | ✅ Active | Parameterized queries throughout |
| **Helmet.js** | ✅ Active | Security headers |
| **CORS Whitelist** | ✅ Active | Only your domains can access |
| **Request Size Limit** | ✅ Active | 1MB default to prevent DoS |
| **Circuit Breaker** | ✅ Active | Stops calls to failing services |
| **Audit Log** | ✅ Active | All actions logged |
| **Failed Login Lockout** | ✅ Active | 5 failed attempts → 15min lockout |
| **HTTPS-Ready** | ✅ Active | Use Nginx for SSL termination |

---

## 🚨 Things You MUST Do

### 1. Change the Default Admin Password

**Critical.** The auto-generated password is printed in the terminal at first start. Change it immediately.

```
Admin Panel → Settings → Admin Settings → Change Password
```

Choose a strong password:
- ✅ At least 12 characters
- ✅ Mix of upper/lowercase, numbers, symbols
- ✅ No dictionary words
- ✅ Different from your other accounts

### 2. Generate a Strong JWT Secret

Edit `backend/.env`:

```env
JWT_SECRET=<your-unique-secret-here>
```

Generate one with:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

This should be 128 characters of random hex.

### 3. Use HTTPS in Production

Never expose your admin panel over plain HTTP. Install Let's Encrypt:

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

Let's Encrypt auto-renews every 90 days.

### 4. Set Production Environment Variable

```env
NODE_ENV=production
```

This enables:
- Stack trace hiding on errors
- Production-only optimizations
- Stricter security checks

---

## ✅ Pre-Production Security Checklist

Before going live, verify each item:

### Configuration

- [ ] `JWT_SECRET` is set to a long random string (not the example)
- [ ] `NODE_ENV=production`
- [ ] `APP_URL` points to your HTTPS domain
- [ ] `FRONTEND_URL` points to your HTTPS domain
- [ ] `ALLOWED_ORIGINS` only includes your actual domains (no `*`)

### Server

- [ ] SSH: key-only authentication enabled (no passwords)
- [ ] SSH: root login disabled
- [ ] UFW firewall active (only 22, 80, 443 open)
- [ ] Fail2Ban running and monitoring SSH + HTTP
- [ ] Automatic security updates enabled
- [ ] Nginx hides server version (`server_tokens off`)
- [ ] HTTPS enforced (HTTP redirects to HTTPS)

### Database

- [ ] SQLite database file not in web root
- [ ] Backup folder not in web root
- [ ] Daily backups scheduled
- [ ] Old backups auto-deleted after 30 days

### Application

- [ ] Admin password is strong (12+ chars, mixed case + symbols)
- [ ] Admin email is valid (for password resets)
- [ ] 2FA enabled on admin account (Settings → Security)
- [ ] SMTP configured with a strong provider (SendGrid, Mailgun)
- [ ] Email sender domain has SPF + DKIM + DMARC records
- [ ] Rate limiting active and tested
- [ ] File upload restrictions active (max size, type whitelist)

### Monitoring

- [ ] Server error log monitoring (Grafana, Sentry, etc.)
- [ ] Uptime monitoring (UptimeRobot, Pingdom)
- [ ] Disk space alerts configured
- [ ] Database backup verification (test restore monthly)

---

## 🛡️ Advanced Hardening

### Enable Two-Factor Authentication

1. Go to **Settings → Admin Settings → Security**
2. Toggle **2FA ON**
3. Scan QR code with Google Authenticator or Authy
4. Save recovery codes in a password manager

### IP Allowlisting

Restrict admin access to specific IPs:

Edit `backend/.env`:
```env
ADMIN_IP_WHITELIST=192.0.2.10,203.0.113.0/24
```

### Webhook Signature Verification

All incoming webhooks should be verified:

```javascript
const crypto = require('crypto');
function verifyWebhook(payload, signature, secret) {
  const expected = crypto.createHmac('sha256', secret)
    .update(payload)
    .digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(expected),
    Buffer.from(signature)
  );
}
```

### Database Encryption

Encrypt sensitive fields in the database:

```javascript
const crypto = require('crypto');
const ENCRYPTION_KEY = process.env.DATA_ENCRYPTION_KEY; // 32-byte hex

function encrypt(text) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY, 'hex'), iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}
```

Generate a key with:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Add to `backend/.env`:
```env
DATA_ENCRYPTION_KEY=<your-32-byte-key>
```

### Session Management

Sessions expire after 24 hours by default. To change:

```env
JWT_EXPIRES_IN=8h
```

To force logout of all users:

```bash
cd backend
echo "[]" > data/blacklisted_tokens.json
pm2 restart bookme
```

### Security Headers

The platform uses Helmet.js by default. Verify headers with:

```bash
curl -I https://yourdomain.com/login
```

You should see:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains`
- `Content-Security-Policy: ...`

---

## 🔍 Vulnerability Scanning

### Built-in Test Suite

```bash
cd backend
node tests/validate.js
```

Runs 40+ security and hardening checks. All must pass for production.

### Check Dependencies for Vulnerabilities

```bash
npm audit --prefix backend
npm audit --prefix frontend
```

Update vulnerable packages:
```bash
npm audit fix
```

### Penetration Testing Tools

Test your installation with:

```bash
# Check for common issues
nmap -sV -p 22,80,443 yourdomain.com

# Check SSL configuration
testssl.sh yourdomain.com

# Check headers
https://securityheaders.com/?q=yourdomain.com
```

---

## 📊 Incident Response

### If You Suspect a Breach

1. **Stop the breach** — Take the platform offline:
   ```bash
   pm2 stop bookme
   ```

2. **Preserve evidence** — Don't delete logs:
   ```bash
   cp backend/data/bookme.db backups/incident-$(date +%Y%m%d).db
   tar czf backups/logs-$(date +%Y%m%d).tar.gz /var/log/nginx /opt/bookme-landing/logs
   ```

3. **Rotate secrets:**
   ```bash
   # Generate new JWT secret
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   # Edit backend/.env and replace JWT_SECRET
   ```

4. **Review the audit log:**
   ```
   Admin Panel → Settings → Audit Log
   ```

5. **Restore from a clean backup:**
   ```bash
   pm2 stop bookme
   cp backups/bookme-20250901.db backend/data/bookme.db
   pm2 start bookme
   ```

6. **Change all admin passwords**

7. **Update all API keys and tokens**

8. **Document the incident** — What happened, what was exposed, what you did

### Reporting Vulnerabilities

If you discover a security issue in the platform itself, please report it responsibly.

---

## 📚 Related Documentation

- [HARDENING_REPORT.md](HARDENING_REPORT.md) — Built-in hardening details
- [SECURITY_AUDIT.md](SECURITY_AUDIT.md) — Security audit findings
- [DEPLOYMENT.md](DEPLOYMENT.md) — Secure deployment guide
