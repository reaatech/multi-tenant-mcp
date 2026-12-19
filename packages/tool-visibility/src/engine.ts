import type { BaseVisibilityPolicy, VisibilityEngine } from './types.js';

export class VisibilityEngineImpl<TPolicy extends BaseVisibilityPolicy>
  implements VisibilityEngine
{
  constructor(
    private readonly policies: Readonly<Record<string, TPolicy>>,
    private readonly defaultVisible = true,
  ) {}

  async filter(items: readonly string[], tenantId: string): Promise<string[]> {
    const visible: string[] = [];
    for (const item of items) {
      if (await this.isVisible(item, tenantId)) {
        visible.push(item);
      }
    }
    return visible;
  }

  async isVisible(itemName: string, tenantId: string): Promise<boolean> {
    const policy = Object.hasOwn(this.policies, tenantId) ? this.policies[tenantId] : undefined;

    if (!policy) {
      return this.defaultVisible;
    }

    switch (policy.type) {
      case 'allow':
        return policy.items?.includes(itemName) ?? false;
      case 'deny':
        return !(policy.items?.includes(itemName) ?? false);
      case 'dynamic':
        return policy.evaluator ? await policy.evaluator(itemName, tenantId) : false;
      default:
        return false;
    }
  }
}
