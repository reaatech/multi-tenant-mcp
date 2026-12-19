import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { FileSystemArtifactStore } from './filesystem-store.js';
import { S3ArtifactStore } from './s3-store.js';

describe('artifact replacement and listing regressions', () => {
  it('allows filesystem replacements within existing quota', async () => {
    const basePath = mkdtempSync(join(tmpdir(), 'mtm-replace-'));
    try {
      const store = new FileSystemArtifactStore(basePath, { maxBytes: 10, maxCount: 1 });
      await store.put('tenant', 'data.txt', '12345', 'text/plain');
      await store.put('tenant', 'data.txt', '67890', 'text/plain');
      expect((await store.get('tenant', 'data.txt')).toString()).toBe('67890');
      expect(await store.list('tenant')).toHaveLength(1);
    } finally {
      rmSync(basePath, { recursive: true, force: true });
    }
  });

  it('preserves full artifact names for prefixed S3 listings', async () => {
    const client = {
      send: vi.fn(async () => ({
        Contents: [
          {
            Key: 'artifacts/tenant/nested/doc.txt',
            Size: 5,
            LastModified: new Date('2024-01-01'),
          },
        ],
      })),
    };
    const store = new S3ArtifactStore(client, 'bucket');
    const artifacts = await store.list('tenant', 'nested/');
    expect(artifacts.map((artifact) => artifact.name)).toEqual(['nested/doc.txt']);
  });

  it('allows S3 replacements within existing quota', async () => {
    const client = {
      send: vi.fn(async (command: { constructor: { name: string } }) => {
        if (command.constructor.name === 'ListObjectsV2Command') {
          return {
            Contents: [
              {
                Key: 'artifacts/tenant/data.txt',
                Size: 10,
                LastModified: new Date('2024-01-01'),
              },
            ],
          };
        }
        return {};
      }),
    };
    const store = new S3ArtifactStore(client, 'bucket', 'artifacts', {
      maxBytes: 10,
      maxCount: 1,
    });
    await expect(
      store.put('tenant', 'data.txt', Buffer.alloc(10), 'text/plain'),
    ).resolves.toMatchObject({ name: 'data.txt', size: 10 });
  });
});
