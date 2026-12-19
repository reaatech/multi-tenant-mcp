---
'@reaatech/multi-tenant-mcp-artifact-store': minor
'@reaatech/multi-tenant-mcp-config-isolation': minor
'@reaatech/multi-tenant-mcp-cost-accounting': minor
'@reaatech/multi-tenant-mcp-middleware': minor
'@reaatech/multi-tenant-mcp-observability': minor
'@reaatech/multi-tenant-mcp-rate-limiter': minor
'@reaatech/multi-tenant-mcp-tenant-resolver': minor
'@reaatech/multi-tenant-mcp-tool-visibility': minor
'@reaatech/multi-tenant-mcp-types': minor
---

Modernize all dependencies, Node.js requirements, CI, and tokenless publishing.

Validate tenant identities and JWT algorithms, fail closed for incomplete visibility policies, make Redis rate limits atomic, prevent configuration mutation and prototype pollution, correct artifact replacement quotas and S3 listing names, keep accounting/logging failures from breaking successful requests, and preserve optional runtime dependencies in published packages. Add real Redis and packed ESM/CJS/type verification. Requires Node.js 22.18 or newer.
