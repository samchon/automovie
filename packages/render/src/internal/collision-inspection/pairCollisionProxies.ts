import { AutoMovieGeometryText } from "@automovie/geometry";

import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";
import type { IPersistentBroadphasePair } from "./IPersistentBroadphasePair";
import type { IPersistentCollisionWorld } from "./IPersistentCollisionWorld";
import { areProxyBoxesOverlapping } from "./areProxyBoxesOverlapping";
import { collisionPairKey } from "./collisionPairKey";

/**
 * Put two proxies in line for the narrow test when their padded bounds meet.
 * Members of one group and pairs that a joint or a built contact excludes are
 * no pair.
 */
export function pairCollisionProxies(
  world: Pick<IPersistentCollisionWorld, "pairCache" | "dirtyPairs">,
  a: IPersistentBodyProxy,
  b: IPersistentBodyProxy,
): void {
  if (
    (a.groupKey !== "" && a.groupKey === b.groupKey) ||
    a.excludedIndices.has(b.index) ||
    !areProxyBoxesOverlapping(a, b)
  )
    return;
  const ordered: boolean = AutoMovieGeometryText.compareCodeUnits(a.id, b.id) <
    0;
  const first: IPersistentBodyProxy = ordered ? a : b;
  const second: IPersistentBodyProxy = ordered ? b : a;
  const pair: IPersistentBroadphasePair = {
    key: collisionPairKey(first.id, second.id),
    first,
    second,
    dirty: true,
    hit: null,
    unavailable: false,
    outcome: null,
    give: 0,
    topologyA: null,
    topologyB: null,
    relElements: null,
    metricA: new Float64Array(6),
    certifiedGap: 0,
  };
  world.pairCache.set(pair.key, pair);
  first.pairs.set(second.index, pair);
  second.pairs.set(first.index, pair);
  world.dirtyPairs.add(pair);
}
