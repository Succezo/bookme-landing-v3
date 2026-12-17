const nodemailer = require('nodemailer');

function createMailer(env = process.env, createTransport = nodemailer.createTransport) {
  const configured = Boolean(env.SMTP_HOST && (env.EMAIL_FROM || env.SMTP_USER));
  let transport;
  async function send(message) {
    if (!configured) return { status: 'not_configured' };
    try {
      transport ||= createTransport({
        host: env.SMTP_HOST,
        port: Number(env.SMTP_PORT || 587),
        secure: env.SMTP_SECURE === 'true' || Number(env.SMTP_PORT) === 465,
        ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } } : {}),
        connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
      });
      const result = await transport.sendMail({ ...message, from: env.EMAIL_FROM || env.SMTP_USER });
      if (result.rejected?.length) return { status: 'failed' };
      return { status: 'sent' };
    } catch { return { status: 'failed' }; }
  }
  return { configured, send };
}

module.exports = { createMailer };
