import type { TenantContextStore } from '@reaatech/multi-tenant-mcp-tenant-resolver';

/**
 * Structured log entry with tenant context.
 */
export interface LogEntry {
  readonly level: 'debug' | 'info' | 'warn' | 'error';
  readonly message: string;
  readonly tenantId?: string;
  readonly timestamp: Date;
  readonly metadata?: Record<string, unknown>;
}

/**
 * Logger interface for tenant-aware structured logging.
 */
export interface TenantLogger {
  debug(message: string, metadata?: Record<string, unknown>): void;
  info(message: string, metadata?: Record<string, unknown>): void;
  warn(message: string, metadata?: Record<string, unknown>): void;
  error(message: string, metadata?: Record<string, unknown>): void;
}

export interface ConsoleTenantLoggerOptions {
  /**
   * Optional context store. When supplied, the current tenant id is
   * read on every log call and prefixed onto the output.
   */
  readonly contextStore?: TenantContextStore;
}

function serializeMetadata(metadata: Record<string, unknown>): string {
  try {
    const serialized = JSON.stringify(metadata);
    if (!serialized) return '{}';
    return serialized.length > 4096 ? `${serialized.slice(0, 4096)}…` : serialized;
  } catch {
    return '[unserializable metadata]';
  }
}

/** Console-based structured logger with tenant context. */
export class ConsoleTenantLogger implements TenantLogger {
  private readonly contextStore?: TenantContextStore;

  constructor(options: ConsoleTenantLoggerOptions = {}) {
    this.contextStore = options.contextStore;
  }

  private log(level: LogEntry['level'], message: string, metadata?: Record<string, unknown>): void {
    const tenantId = this.contextStore?.get()?.tenantId;
    const prefix = tenantId ? `[tenant=${tenantId}] ` : '';
    const meta = metadata ? ` ${serializeMetadata(metadata)}` : '';
    const line = `${prefix}${message}${meta}`;

    switch (level) {
      case 'debug':
        console.debug(line);
        break;
      case 'info':
        console.info(line);
        break;
      case 'warn':
        console.warn(line);
        break;
      case 'error':
        console.error(line);
        break;
    }
  }

  debug(message: string, metadata?: Record<string, unknown>): void {
    this.log('debug', message, metadata);
  }

  info(message: string, metadata?: Record<string, unknown>): void {
    this.log('info', message, metadata);
  }

  warn(message: string, metadata?: Record<string, unknown>): void {
    this.log('warn', message, metadata);
  }

  error(message: string, metadata?: Record<string, unknown>): void {
    this.log('error', message, metadata);
  }
}
