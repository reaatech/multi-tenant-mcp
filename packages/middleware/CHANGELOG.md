# @reaatech/multi-tenant-mcp-middleware

## 0.2.0

### Minor Changes

- [#156](https://github.com/reaatech/multi-tenant-mcp/pull/156) [`eae25da`](https://github.com/reaatech/multi-tenant-mcp/commit/eae25da8ca8ae7e9e59bf8f2fa30d943d3a11996) Thanks [@reaatech](https://github.com/reaatech)! - Modernize all dependencies, Node.js requirements, CI, and tokenless publishing.

  Validate tenant identities and JWT algorithms, fail closed for incomplete visibility policies, make Redis rate limits atomic, prevent configuration mutation and prototype pollution, correct artifact replacement quotas and S3 listing names, keep accounting/logging failures from breaking successful requests, and preserve optional runtime dependencies in published packages. Add real Redis and packed ESM/CJS/type verification. Requires Node.js 22.18 or newer.

### Patch Changes

- Updated dependencies [[`eae25da`](https://github.com/reaatech/multi-tenant-mcp/commit/eae25da8ca8ae7e9e59bf8f2fa30d943d3a11996)]:
  - @reaatech/multi-tenant-mcp-artifact-store@0.2.0
  - @reaatech/multi-tenant-mcp-config-isolation@0.2.0
  - @reaatech/multi-tenant-mcp-cost-accounting@0.2.0
  - @reaatech/multi-tenant-mcp-observability@0.2.0
  - @reaatech/multi-tenant-mcp-rate-limiter@0.2.0
  - @reaatech/multi-tenant-mcp-tenant-resolver@0.2.0
  - @reaatech/multi-tenant-mcp-tool-visibility@0.2.0
  - @reaatech/multi-tenant-mcp-types@0.2.0
