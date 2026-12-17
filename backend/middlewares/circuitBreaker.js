// ============================================================
//  CIRCUIT BREAKER
//  Prevents cascade failures when external services are down
// ============================================================

const CircuitBreaker = (() => {
  const states = new Map();

  function getState(name) {
    if (!states.has(name)) {
      states.set(name, {
        failures: 0,
        lastFailure: 0,
        state: 'closed', // closed=ok, open=failing, half-open=testing
        nextAttempt: 0,
      });
    }
    return states.get(name);
  }

  function wrap(fn, name, options = {}) {
    const threshold = options.failureThreshold || 5;
    const resetTime = options.resetTime || 30000; // 30s
    const halfOpenMax = options.halfOpenMax || 1;

    return async (...args) => {
      const state = getState(name);

      // If open and still in cooldown, fail fast
      if (state.state === 'open') {
        if (Date.now() < state.nextAttempt) {
          const err = new Error(`Circuit breaker open for ${name}`);
          err.code = 'CIRCUIT_BREAKER_OPEN';
          throw err;
        }
        // Transition to half-open
        state.state = 'half-open';
        state.halfOpenAttempts = 0;
      }

      try {
        const result = await fn(...args);
        // Success: close the circuit
        state.failures = 0;
        state.state = 'closed';
        return result;
      } catch (err) {
        state.failures++;
        state.lastFailure = Date.now();

        if (state.state === 'half-open' || state.failures >= threshold) {
          state.state = 'open';
          state.nextAttempt = Date.now() + resetTime;
        }
        throw err;
      }
    };
  }

  function getStatus(name) {
    const state = getState(name);
    return {
      name,
      state: state.state,
      failures: state.failures,
      lastFailure: state.lastFailure ? new Date(state.lastFailure).toISOString() : null,
      nextAttempt: state.state === 'open' ? new Date(state.nextAttempt).toISOString() : null,
    };
  }

  function getAllStatuses() {
    return Array.from(states.entries()).map(([name, s]) => getStatus(name));
  }

  function reset(name) {
    if (name) {
      const state = getState(name);
      state.failures = 0;
      state.state = 'closed';
      state.nextAttempt = 0;
    } else {
      states.clear();
    }
  }

  return { wrap, getStatus, getAllStatuses, reset };
})();

module.exports = CircuitBreaker;
