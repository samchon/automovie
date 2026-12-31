import type { IElimination } from "./IElimination";
import type { ILooseLayout } from "./ILooseLayout";
import type { ILooseWorkspace } from "./ILooseWorkspace";
import { MAX_SYMBOLIC } from "./MAX_SYMBOLIC";
import { prepareElimination } from "./prepareElimination";

/**
 * Give the order of elimination that an earlier span made for the same nodes and joints, or make it.
 *
 * It depends on nothing else, and on the joints only as a set. So all of them are compared, and a hold that let go or a
 * joint that came off is never answered with what held before.
 *
 * @param layouts Those of the request, the ones used last at the end. It is written.
 * @param key What pushes each other, empty where nothing does. The layout without a push is never dropped.
 */
export function keepElimination(
  layouts: Map<string, ILooseLayout>,
  key: string,
  sizes: readonly number[],
  conditions: readonly boolean[],
  joints: readonly (readonly [number, number])[],
  storage?: ILooseWorkspace,
): IElimination {
  const nodes: number = sizes.length;
  const own: Set<number> = new Set();
  for (const [a, b] of joints)
    if (a !== b) own.add(Math.min(a, b) * nodes + Math.max(a, b));

  const known: ILooseLayout | undefined = layouts.get(key);
  layouts.delete(key);
  if (
    known &&
    known.joints.length === own.size &&
    known.conditions.length === nodes &&
    known.conditions.every((condition, node) => condition === conditions[node]) &&
    known.elimination.sizes.every((size, node) => size === sizes[node]) &&
    known.joints.every((joint) => own.has(joint))
  ) {
    layouts.set(key, known);
    return known.elimination;
  }
  known?.releaseKey?.();
  // Drop the old key before allocating its replacement. Its elimination
  // can still belong to a span, but no span reads the sorted key.
  if (key !== "" && layouts.size >= MAX_SYMBOLIC + (layouts.has("") ? 1 : 0))
    for (const oldest of layouts.keys())
      if (oldest !== "") {
        layouts.get(oldest)?.releaseKey?.();
        layouts.delete(oldest);
        break;
      }
  const elimination: IElimination = prepareElimination(sizes, conditions, joints, storage);
  const releaseKey = own.size ? storage?.retain(own.size * Float64Array.BYTES_PER_ELEMENT) : undefined;
  const sorted = Float64Array.from(own).sort();
  layouts.set(key, { conditions, joints: sorted, elimination, ...(releaseKey && { releaseKey }) });
  return elimination;
}
