const test = require('node:test');
const assert = require('node:assert/strict');
const { createMailer } = require('../services/transactional-email');

test('unconfigured email is explicit and never opens a transport', async () => {
  const mailer = createMailer({}, () => { throw new Error('unexpected transport'); });
  assert.equal(mailer.configured, false);
  assert.deepEqual(await mailer.send({ to: 'recipient@example.test' }), { status: 'not_configured' });
});

test('configured email uses one transport and the configured sender', async () => {
  let transports = 0;
  const messages = [];
  const mailer = createMailer({ SMTP_HOST: 'smtp.example.test', SMTP_PORT: '465', EMAIL_FROM: 'sender@example.test' }, options => {
    transports++;
    assert.equal(options.secure, true);
    return { sendMail: async message => { messages.push(message); return { rejected: [] }; } };
  });
  for (let i = 0; i < 2; i++) assert.equal((await mailer.send({ to: 'recipient@example.test', text: 'Test', from: 'wrong@example.test' })).status, 'sent');
  assert.equal(transports, 1);
  assert.equal(messages[0].from, 'sender@example.test');
});

test('provider failures and rejected recipients are not reported as sent', async () => {
  for (const sendMail of [async () => { throw new Error('Connection refused'); }, async () => ({ rejected: ['recipient@example.test'] })]) {
    const mailer = createMailer({ SMTP_HOST: 'smtp.example.test', EMAIL_FROM: 'sender@example.test' }, () => ({ sendMail }));
    assert.equal((await mailer.send({ to: 'recipient@example.test' })).status, 'failed');
  }
});

test('transport initialization failure is reported as failed', async () => {
  const mailer = createMailer({ SMTP_HOST: 'smtp.example.test', EMAIL_FROM: 'sender@example.test' }, () => { throw new Error('Invalid transport'); });
  assert.deepEqual(await mailer.send({to:'recipient@example.test'}),{status:'failed'});
});
