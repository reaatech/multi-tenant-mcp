import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scratch = process.env.RUNNER_TEMP ?? path.resolve(root, '..', '.work');
await mkdir(scratch, { recursive: true });
const temporary = await mkdtemp(path.join(scratch, 'multi-tenant-packed-'));
const suffixes = [
  'types',
  'tenant-resolver',
  'rate-limiter',
  'tool-visibility',
  'cost-accounting',
  'artifact-store',
  'config-isolation',
  'observability',
  'middleware',
];
const packages = suffixes.map((suffix) => `@reaatech/multi-tenant-mcp-${suffix}`);
const run = (command, args, options = {}) =>
  execFileSync(command, args, { encoding: 'utf8', ...options });

try {
  for (const name of packages) {
    run('pnpm', ['--filter', name, 'pack', '--pack-destination', temporary], {
      cwd: root,
      stdio: 'inherit',
    });
  }
  const archives = (await readdir(temporary))
    .filter((file) => file.endsWith('.tgz'))
    .map((file) => path.join(temporary, file));
  assert.equal(archives.length, packages.length);

  const consumer = path.join(temporary, 'consumer');
  await mkdir(consumer);
  await writeFile(
    path.join(consumer, 'package.json'),
    JSON.stringify({ private: true, type: 'module' }),
  );
  run('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', ...archives], {
    cwd: consumer,
    stdio: 'inherit',
  });

  await writeFile(
    path.join(consumer, 'esm.mjs'),
    `import assert from 'node:assert/strict';
import { assertValidTenantId } from '@reaatech/multi-tenant-mcp-types';
import { HeaderTenantResolver, TenantContextStore } from '@reaatech/multi-tenant-mcp-tenant-resolver';
import { MemoryRateLimitStore } from '@reaatech/multi-tenant-mcp-rate-limiter';
import { VisibilityEngineImpl } from '@reaatech/multi-tenant-mcp-tool-visibility';
import { InMemoryCostTracker } from '@reaatech/multi-tenant-mcp-cost-accounting';
import { FileSystemArtifactStore, S3ArtifactStore } from '@reaatech/multi-tenant-mcp-artifact-store';
import { InMemoryConfigStore } from '@reaatech/multi-tenant-mcp-config-isolation';
import { MetricsCollector } from '@reaatech/multi-tenant-mcp-observability';
import { createMultiTenantMiddleware } from '@reaatech/multi-tenant-mcp-middleware';
assertValidTenantId('tenant');
assert.equal(new HeaderTenantResolver({ header: 'x-tenant' }).resolve({ headers: { 'x-tenant': 'tenant' } })?.tenantId, 'tenant');
assert.equal(new MemoryRateLimitStore({ requestsPerMinute: 1, tokensPerMinute: 1 }).check('tenant', 0, true).allowed, true);
assert.equal(await new VisibilityEngineImpl({ tenant: { type: 'allow', items: ['tool'] } }).isVisible('other', 'tenant'), false);
assert.equal(new InMemoryCostTracker().getAccount('tenant').totalCalls, 0);
assert.equal(typeof FileSystemArtifactStore, 'function');
assert.equal(typeof S3ArtifactStore, 'function');
const configs = new InMemoryConfigStore();
await configs.set('tenant', { nested: { value: 1 } });
assert.deepEqual(await configs.get('tenant'), { nested: { value: 1 } });
assert.equal(new MetricsCollector().snapshot().requests._default, undefined);
assert.equal(typeof createMultiTenantMiddleware({ tenantContextStore: new TenantContextStore() }).handle, 'function');
console.log('esm ok');
`,
  );
  run('node', ['esm.mjs'], { cwd: consumer, stdio: 'inherit' });

  await writeFile(
    path.join(consumer, 'cjs.cjs'),
    `const assert = require('node:assert/strict');
for (const suffix of ['types','tenant-resolver','rate-limiter','tool-visibility','cost-accounting','artifact-store','config-isolation','observability','middleware']) {
  const api = require('@reaatech/multi-tenant-mcp-' + suffix);
  assert(Object.keys(api).length > 0, suffix + ' has no CJS exports');
}
console.log('cjs ok');
`,
  );
  run('node', ['cjs.cjs'], { cwd: consumer, stdio: 'inherit' });

  const typesFile = path.join(consumer, 'types.ts');
  await writeFile(
    typesFile,
    `import type { TenantContext } from '@reaatech/multi-tenant-mcp-types';
import { HeaderTenantResolver, TenantContextStore } from '@reaatech/multi-tenant-mcp-tenant-resolver';
import { createMultiTenantMiddleware, type MultiTenantMiddlewareConfig } from '@reaatech/multi-tenant-mcp-middleware';
const context: TenantContext = { tenantId: 'tenant', metadata: {}, resolvedAt: new Date() };
const resolver: HeaderTenantResolver = new HeaderTenantResolver({ header: 'x-tenant' });
const config: MultiTenantMiddlewareConfig = { tenantContextStore: new TenantContextStore() };
void resolver;
void context;
void createMultiTenantMiddleware;
void config;
`,
  );
  run(
    'pnpm',
    [
      'exec',
      'tsc',
      '--ignoreConfig',
      '--noEmit',
      '--strict',
      '--skipLibCheck',
      '--module',
      'nodenext',
      '--moduleResolution',
      'nodenext',
      '--target',
      'es2022',
      typesFile,
    ],
    { cwd: root, stdio: 'inherit' },
  );
  console.log('types ok');
  console.log('Packed packages verified.');
} finally {
  await rm(temporary, { recursive: true, force: true });
}
