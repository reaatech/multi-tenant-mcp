# Security Policy

## Supported Versions

Security fixes are provided for the latest published release of each `@reaatech/multi-tenant-mcp-*` package. Upgrade to the current release before requesting support.

## Reporting a Vulnerability

Use [GitHub private vulnerability reporting](https://github.com/reaatech/multi-tenant-mcp/security/advisories/new) or email rick@reaatech.com with the affected package/version, reproduction steps, impact, and available mitigations. Maintainers will coordinate remediation, release, and advisory publication before disclosure.

## Supply Chain

- Packages are published from GitHub Actions through npm trusted publishing (OIDC), without long-lived npm tokens.
- CI-published versions carry npm provenance attestations.
- CI runs strict dependency auditing, Trivy, and standalone CodeQL.

## Threat Model

This library's core value is tenant isolation. Reports are especially welcome for:

- Path or object-key traversal that crosses tenant boundaries in artifact stores.
- Tenant ID injection or spoofing through headers, JWT claims, or AsyncLocalStorage context.
- Unbounded memory growth driven by caller-controlled identifiers.
- JWT signature, algorithm, audience, or issuer bypasses.
- Information leaks through logs, metrics labels, or emitted usage events.
- Rate-limit or visibility-policy fail-open behavior.

## Security Model

Tenant IDs are validated at resolver and middleware boundaries and before storage/rate-limit keys are built. JWT verification restricts accepted algorithms, with HS256 as the default; configure explicit algorithms for public-key deployments. Header-based resolution must only trust headers set by an authenticated transport or reverse proxy.

Dynamic or malformed visibility policies fail closed. Redis rate-limit updates are atomic. Configuration stores clone values at trust boundaries and reject prototype-polluting keys. Artifact stores validate tenant IDs and relative artifact names and enforce replacement-aware quotas.

Applications remain responsible for authenticating transport connections, validating request payloads in user handlers, protecting storage credentials, and configuring issuer/audience checks appropriate to their identity provider.
