import type { IAutoMovieMesh } from "@automovie/interface";

import type { ISkinReaches } from "./ISkinReaches";
import type { IStagedFold } from "./IStagedFold";

/**
 * List what the surface of a skin follows: the two sides of every contact that is
 * resolved, and with correctives or strain each joint between the bones of the
 * skin.
 *
 * Both links of a contact are seen from each other, because the further point
 * decides how fast they close.
 *
 * @param reaches The levers of the skin, as `measureSkinReaches` gives them.
 * @param linkOf Number of the link that carries a bone.
 * @param parentOf Number of the link above a link, -1 above the root.
 */
export function listStagedFolds(
  { skin, contact }: Pick<IAutoMovieMesh, "skin" | "contact">,
  reaches: ISkinReaches,
  linkOf: (bone: string) => number,
  parentOf: (link: number) => number,
): readonly IStagedFold[] {
  const folds: Map<string, IStagedFold> = new Map();
  function add(from: number, to: number, radius: number): void {
    if (from === to) return;
    const key: string = `${from}:${to}`;
    folds.set(key, {
      from,
      to,
      radius: Math.max(radius, folds.get(key)?.radius ?? 0),
    });
  }
  if (contact) {
    const { carriers, pairs } = contact;
    for (const [a, b] of pairs) {
      add(linkOf(carriers[a]!), linkOf(carriers[b]!), reaches.regions[b]!);
      add(linkOf(carriers[b]!), linkOf(carriers[a]!), reaches.regions[a]!);
    }
  }
  for (const [joint, radius] of reaches.joints.entries()) {
    const link: number = linkOf(skin!.joints[joint]!);
    if (radius > 0 && parentOf(link) >= 0) add(parentOf(link), link, radius);
  }
  return [...folds.values()];
}
