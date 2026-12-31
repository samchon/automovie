import { effectValueFromDomain } from "./effectValueFromDomain";
import { prepareEffectDomain } from "./prepareEffectDomain";

/**
 * Preserve the compiled-effect v1 stream while the public multi-part sampler
 * serves new domains. The effect digest does not carry a sampler version, so
 * changing this fold would make identical compiled bytes replay differently.
 */
export function effectValue(
  seed: number,
  index: number,
  domain: number,
): number {
  return effectValueFromDomain(prepareEffectDomain(seed, domain), index);
}
