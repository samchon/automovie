import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

import { prepareSweepAndPrune } from "../spatial-search/prepareSweepAndPrune";

/**
 * Cull weapon–body pairs using swept axis-aligned bounding boxes via the
 * engine's sort-and-sweep broadphase (`prepareSweepAndPrune`, citing FCL
 * `SSaPCollisionManager::collide`, `include/fcl/broadphase/broadphase_SSaP-inl.h:411-486`,
 * fcl ae86ecd, BSD-3-Clause, and Bullet `btAxisSweep3Internal::sortMinDown`,
 * `src/BulletCollision/BroadphaseCollision/btAxisSweep3Internal.h:752-800`,
 * bullet3 d3afe76, zlib).
 *
 * Returns `undefined` when no weapon or no body supplies bounds (nothing can
 * be pruned). Otherwise returns, for each weapon index, the ascending array of
 * non-owner body indices whose swept bounds overlap the weapon's, or that are
 * unbounded. Ascending body order preserves the exact minimum-distance
 * tie-breaking of the unculled scan.
 *
 * @param weapons Active weapons in the scope.
 * @param weaponBoxes Swept world bounds for each weapon, or undefined when unbounded.
 * @param bodies Bodies in the scope.
 * @param bodyBoxes Swept world bounds for each body, or undefined when unbounded.
 * @returns Per-weapon ascending candidate body indices, or undefined when unculled.
 */
export function sweepContactBoundsPairs(
  weapons: readonly Pick<IAutoMovieResolveContactEvents.IWeapon, "owner">[],
  weaponBoxes: readonly (IAutoMovieResolveContactEvents.IBounds | undefined)[],
  bodies: readonly Pick<IAutoMovieResolveContactEvents.IBody, "id">[],
  bodyBoxes: readonly (IAutoMovieResolveContactEvents.IBounds | undefined)[],
): number[][] | undefined {
  const boundedWeapons: number[] = [];
  const unboundedWeapons: number[] = [];
  for (let w: number = 0; w < weapons.length; ++w) {
    if (weaponBoxes[w] !== undefined) boundedWeapons.push(w);
    else unboundedWeapons.push(w);
  }
  const boundedBodies: number[] = [];
  const unboundedBodies: number[] = [];
  for (let b: number = 0; b < bodies.length; ++b) {
    if (bodyBoxes[b] !== undefined) boundedBodies.push(b);
    else unboundedBodies.push(b);
  }
  const bw: number = boundedWeapons.length;
  const bb: number = boundedBodies.length;
  if (bw === 0 || bb === 0) return undefined;

  const candidates: number[][] = Array.from(
    { length: weapons.length },
    (): number[] => [],
  );
  const packed: Float64Array = new Float64Array((bw + bb) * 6);
  for (let i: number = 0; i < bw; ++i) {
    const box: IAutoMovieResolveContactEvents.IBounds = weaponBoxes[boundedWeapons[i]!]!;
    const at: number = i * 6;
    packed[at] = box.min.x;
    packed[at + 1] = box.min.y;
    packed[at + 2] = box.min.z;
    packed[at + 3] = box.max.x;
    packed[at + 4] = box.max.y;
    packed[at + 5] = box.max.z;
  }
  for (let i: number = 0; i < bb; ++i) {
    const box: IAutoMovieResolveContactEvents.IBounds = bodyBoxes[boundedBodies[i]!]!;
    const at: number = (bw + i) * 6;
    packed[at] = box.min.x;
    packed[at + 1] = box.min.y;
    packed[at + 2] = box.min.z;
    packed[at + 3] = box.max.x;
    packed[at + 4] = box.max.y;
    packed[at + 5] = box.max.z;
  }
  prepareSweepAndPrune(bw + bb)(packed, (one: number, other: number): void => {
    if (one >= bw || other < bw) return;
    const w: number = boundedWeapons[one]!;
    const b: number = boundedBodies[other - bw]!;
    if (bodies[b]!.id !== weapons[w]!.owner) candidates[w]!.push(b);
  });

  for (const w of unboundedWeapons) {
    const owner: string = weapons[w]!.owner;
    const list: number[] = candidates[w]!;
    for (let b: number = 0; b < bodies.length; ++b)
      if (bodies[b]!.id !== owner) list.push(b);
  }
  if (unboundedBodies.length > 0)
    for (const w of boundedWeapons) {
      const owner: string = weapons[w]!.owner;
      const list: number[] = candidates[w]!;
      for (const b of unboundedBodies)
        if (bodies[b]!.id !== owner) list.push(b);
    }

  for (const w of boundedWeapons) {
    const list: number[] = candidates[w]!;
    if (list.length > 1) list.sort((a: number, b: number): number => a - b);
  }
  return candidates;
}
