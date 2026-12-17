const express = require('express');
const { auth } = require('../middlewares/auth');
const router = express.Router();

router.get('/providers', (req, res) => {
  res.json({ providers: [] });
});

router.get('/accounts', auth, (req, res) => {
  res.json({ accounts: [] });
});

router.post('/connect', auth, (req, res) => {
  res.json({ authUrl: null });
});

router.post('/disconnect/:id', auth, (req, res) => {
  res.json({ disconnected: true });
});

module.exports = router;
