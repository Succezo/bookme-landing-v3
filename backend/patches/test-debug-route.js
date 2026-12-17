const crypto = require('crypto');

module.exports = function testDebugRoutes(app, db) {
  // Override the booking POST route with detailed logging
  // Use regex to find and override the booking route
  const origListen = app.listen;
  app.listen = function(...args) {
    const server = origListen.apply(this, args);
    server.once('listening', () => {
      // Store reference to test
    });
    return server;
  };
};
