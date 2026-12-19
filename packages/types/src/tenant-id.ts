export const MAX_TENANT_ID_LENGTH = 256;
export const TENANT_ID_PATTERN = /^[a-zA-Z0-9_:.-]+$/;

export function assertValidTenantId(tenantId: string): void {
  if (
    typeof tenantId !== 'string' ||
    tenantId.length === 0 ||
    tenantId.length > MAX_TENANT_ID_LENGTH ||
    !TENANT_ID_PATTERN.test(tenantId) ||
    tenantId === '.' ||
    tenantId === '..'
  ) {
    throw new Error(
      `Invalid tenantId: must be 1-${MAX_TENANT_ID_LENGTH} characters containing only letters, numbers, _, :, ., or -`,
    );
  }
}
