import type { IAutoMovieSceneCollision, IAutoMovieSubjectBox } from "@automovie/interface";

import type { ICollectedCollisionParts } from "./ICollectedCollisionParts";
import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import type { IPersistentCollisionWorld } from "./IPersistentCollisionWorld";

/** Later placements replace this snapshot so motion readers retain their own instant. */
export function collectPersistentParts(world: IPersistentCollisionWorld): ICollectedCollisionParts {
  if (world.collected) return world.collected;
  const parts: IAutoMovieSceneCollision.IPart[] = new Array(world.proxies.length);
  let placedBoxes: (IAutoMovieSubjectBox | undefined)[] | undefined;
  const surfaces: Map<string, ICollisionPartSurface> = new Map();
  const reasons: Map<string, string> = new Map();
  for (const proxy of world.proxies) {
    parts[proxy.index] = proxy.part;
    if (proxy.placedBox)
      (placedBoxes ??= new Array(world.proxies.length))[proxy.index] = proxy.placedBox;
    if (proxy.surface !== undefined) surfaces.set(proxy.id, proxy.surface);
    if (proxy.reason !== undefined) reasons.set(proxy.id, proxy.reason);
  }
  world.collected = {
    parts, surfaces, reasons, boundsDeferred: false, truncated: false,
    ...(placedBoxes && { placedBoxes }),
    exclusions: world.exclusions, owners: world.owners, bodies: world.bodies,
  };
  return world.collected;
}
