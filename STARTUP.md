# Startup failures

A fresh SQLite startup reported 5 module failures. Do not deploy until these are resolved. Check module dependencies, route authorization and schema migrations against a copy of existing data before enabling affected features.

```text
Failed to load ai-automation.js: Cannot find module './server.js'
Failed to load ecommerce-suite.js: no such column: page_id
Failed to load marketing-automation.js: no such column: page_id
Failed to load performance-security-suite.js: no such column: page_id
Failed to load advanced-scheduler.js: no such column: page_id
```
