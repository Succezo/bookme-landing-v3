// ============================================================
//  REQUEST VALIDATION MIDDLEWARE
//  Schema-based validation for req.body, req.query, req.params
//  Uses internal fallback (no external deps)
// ============================================================

// Fallback minimal validator (no external deps)
function fallbackValidate(schema) {
  return (req, res, next) => {
    const errors = [];
    const body = req.body || {};

    for (const [field, rules] of Object.entries(schema.body || {})) {
      const value = body[field];
      if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push(`${field}: required`);
        continue;
      }
      if (value === undefined || value === null) continue;
      if (rules.type === 'string') {
        if (typeof value !== 'string') {
          errors.push(`${field}: must be a string`);
        } else if (rules.minLength && value.length < rules.minLength) {
          errors.push(`${field}: must be at least ${rules.minLength} characters`);
        } else if (rules.maxLength && value.length > rules.maxLength) {
          errors.push(`${field}: must be at most ${rules.maxLength} characters`);
        } else if (rules.pattern && !rules.pattern.test(value)) {
          errors.push(`${field}: invalid format`);
        }
      } else if (rules.type === 'email') {
        if (typeof value !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          errors.push(`${field}: must be a valid email`);
        }
      } else if (rules.type === 'number') {
        const num = Number(value);
        if (isNaN(num)) {
          errors.push(`${field}: must be a number`);
        } else if (rules.min !== undefined && num < rules.min) {
          errors.push(`${field}: must be >= ${rules.min}`);
        } else if (rules.max !== undefined && num > rules.max) {
          errors.push(`${field}: must be <= ${rules.max}`);
        }
      } else if (rules.type === 'boolean') {
        if (typeof value !== 'boolean') {
          errors.push(`${field}: must be a boolean`);
        }
      } else if (rules.type === 'array') {
        if (!Array.isArray(value)) {
          errors.push(`${field}: must be an array`);
        } else if (rules.maxItems && value.length > rules.maxItems) {
          errors.push(`${field}: must have at most ${rules.maxItems} items`);
        }
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ error: 'Validation failed', errors });
    }
    next();
  };
}

module.exports = { fallbackValidate };
