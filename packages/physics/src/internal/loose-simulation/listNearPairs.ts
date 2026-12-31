import { AutoMovieGeometryMath } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { STATE } from "../free-flight/STATE";
import { placeMove } from "../free-flight/placeMove";
import { writeBallBox } from "../free-flight/writeBallBox";
import { readPoint } from "../influence/readPoint";
import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseGap } from "./ILooseGap";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { boundLooseLinks } from "./boundLooseLinks";
import { findBoxes } from "./findBoxes";
import { fitBoxTree } from "./fitBoxTree";
import { followGaps } from "./followGaps";
import { placeLooseLinks } from "./placeLooseLinks";
import { readMeetGaps } from "./readMeetGaps";
import { readPairs } from "./readPairs";
import { readSpeed } from "./readSpeed";

/** Share by which the boxes are wider than they have to be, so that no rounding leaves a pair out. */
const WIDER: number = 1 / 1_048_576;

/**
 * List the pairs that can meet within a step, with their distance at its begin.
 *
 * Uses an O(S + P + R) centroid-shifted triangle-inequality upper bound on
 * relative speeds across points, rigid bodies, and solids, and refits a
 * persistent solid AABB tree across substeps.
 *
 * The speeds at the begin do not tell what a force or a push gives within the step. {@link prepareNearing} bounds behind
 * it how far everything went, and the step is made anew with a wider list where that is more than what was looked at.
 *
 * @param frames The link of each solid at the begin of the step.
 */
export function listNearPairs(
  one: ILooseCase,
  { pairs, meets, solidTreeCache, searched }: Pick<ILooseSpan, "pairs" | "meets" | "solidTreeCache" | "searched">,
  { places, speeds, rigids: states }: ILooseState,
  frames: readonly Float64Array[],
  second: number,
  length: number,
  options?: {
    readonly pointStart?: number;
    readonly pointEnd?: number;
    readonly includeRigids?: boolean;

    /** The root of each rigid body at the begin, from {@link writeRoots}. Absent, they are written here. */
    readonly roots?: readonly Float64Array[];

    /** Metres within which they are looked for at least, where more than the speeds at the begin tells how far they go. */
    readonly least?: number;
  },
): INears {
  const { rigids, solids, links, distance, props: { gravity } } = one;
  const totalPoints: number = places.length / 3;
  const pointStart: number = options?.pointStart ?? 0;
  const pointEnd: number = options?.pointEnd ?? totalPoints;
  const includeRigids: boolean = options?.includeRigids ?? true;
  let fast: number = 0;

  if (frames.length > 0) {
    // Compute a shared centroid so origin offsets never inflate |omega x (p - o)|.
    let cx: number = 0;
    let cy: number = 0;
    let cz: number = 0;
    let count: number = 0;
    for (let point: number = pointStart; point < pointEnd; ++point) {
      cx += places[3 * point]!;
      cy += places[3 * point + 1]!;
      cz += places[3 * point + 2]!;
      ++count;
    }
    if (includeRigids) {
      for (let number: number = 0; number < rigids.length; ++number) {
        const at: number = STATE * number;
        cx += states[at]!;
        cy += states[at + 1]!;
        cz += states[at + 2]!;
        ++count;
      }
    }
    if (count > 0) {
      // Any reference point works for the triangle inequality, so 0 serves where the sum overflowed.
      cx = AutoMovieGeometryMath.overflowsBinary64(cx) ? 0 : cx / count;
      cy = AutoMovieGeometryMath.overflowsBinary64(cy) ? 0 : cy / count;
      cz = AutoMovieGeometryMath.overflowsBinary64(cz) ? 0 : cz / count;
    }
    const center: readonly [number, number, number] = [cx, cy, cz];

    let maxPointSpeed: number = 0;
    let maxPointDist: number = 0;
    for (let point: number = pointStart; point < pointEnd; ++point) {
      const idx: number = 3 * point;
      const vx: number = speeds[idx]!;
      const vy: number = speeds[idx + 1]!;
      const vz: number = speeds[idx + 2]!;
      const spd: number = upperHypot3(vx, vy, vz);
      if (spd > maxPointSpeed) maxPointSpeed = spd;
      const dx: number = places[idx]! - cx;
      const dy: number = places[idx + 1]! - cy;
      const dz: number = places[idx + 2]! - cz;
      const dist: number = upperHypot3(dx, dy, dz);
      if (dist > maxPointDist) maxPointDist = dist;
    }

    let maxRigidSpeed: number = 0;
    let maxRigidReachDist: number = 0;
    let hasRigidCandidate: boolean = false;
    let maxMovedSpeed: number = 0;
    let maxMovedReachDist: number = 0;
    let hasMovedSolid: boolean = false;

    if (includeRigids && rigids.length > 0) {
      const skipOnlySelf: boolean =
        frames.length === 1 && rigids.length === 1 && solids[0]!.rigid === 0;
      if (!skipOnlySelf) {
        hasRigidCandidate = true;
        for (let number: number = 0; number < rigids.length; ++number) {
          const at: number = STATE * number;
          const reach: number = rigids[number]!.reach;
          const vx: number = states[at + 7]!;
          const vy: number = states[at + 8]!;
          const vz: number = states[at + 9]!;
          const wx: number = states[at + 10]!;
          const wy: number = states[at + 11]!;
          const wz: number = states[at + 12]!;
          const spd: number =
            upperSum(upperHypot3(vx, vy, vz), upperProduct(reach, upperHypot3(wx, wy, wz)));
          if (spd > maxRigidSpeed) maxRigidSpeed = spd;
          const dx: number = states[at]! - cx;
          const dy: number = states[at + 1]! - cy;
          const dz: number = states[at + 2]! - cz;
          const rd: number = upperSum(upperHypot3(dx, dy, dz), reach);
          if (rd > maxRigidReachDist) maxRigidReachDist = rd;
        }
        for (let number: number = 0; number < solids.length; ++number) {
          const rigid: number = solids[number]!.rigid;
          if (rigid < 0 || rigids[rigid]!.shape.firm || !links!.links[number]!.solids.length) continue;
          hasMovedSolid = true;
          const own: Float64Array = frames[number]!;
          const x: number = links!.balls[4 * number]!;
          const y: number = links!.balls[4 * number + 1]!;
          const z: number = links!.balls[4 * number + 2]!;
          const radius: number = links!.balls[4 * number + 3]!;
          const middle: readonly number[] = readPoint(own, 0, { x, y, z });
          const to: readonly number[] = readSpeed(own, middle);
          const wx: number = own[15]!;
          const wy: number = own[16]!;
          const wz: number = own[17]!;
          const spd: number =
            upperSum(upperHypot3(to[0]!, to[1]!, to[2]!), upperProduct(radius, upperHypot3(wx, wy, wz)));
          if (spd > maxMovedSpeed) maxMovedSpeed = spd;
          const dx: number = middle[0]! - cx;
          const dy: number = middle[1]! - cy;
          const dz: number = middle[2]! - cz;
          const rd: number = upperSum(upperHypot3(dx, dy, dz), radius);
          if (rd > maxMovedReachDist) maxMovedReachDist = rd;
        }
      }
    }

    const hasPoints: boolean = pointEnd > pointStart;
    for (let solid: number = 0; solid < frames.length; ++solid) {
      if (links?.links[solid]?.solids.length === 0) continue;
      const frame: Float64Array = frames[solid]!;
      const vc: readonly number[] = readSpeed(frame, center);
      const vFrame = upperHypot3(vc[0]!, vc[1]!, vc[2]!);
      const wx: number = frame[15]!;
      const wy: number = frame[16]!;
      const wz: number = frame[17]!;
      const wFrame: number = upperHypot3(wx, wy, wz);
      if (hasPoints) {
        const bound: number = upperSum(upperSum(maxPointSpeed, vFrame), upperProduct(wFrame, maxPointDist));
        if (bound > fast) fast = bound;
      }
      if (hasRigidCandidate) {
        const bound: number =
          upperSum(upperSum(maxRigidSpeed, vFrame), upperProduct(wFrame, maxRigidReachDist));
        if (bound > fast) fast = bound;
      }
      if (hasMovedSolid) {
        const bound: number =
          upperSum(upperSum(maxMovedSpeed, vFrame), upperProduct(wFrame, maxMovedReachDist));
        if (bound > fast) fast = bound;
      }
    }
  }

  const acceleration = upperHypot3(gravity.x, gravity.y, gravity.z);
  const travel = upperProduct(length, upperSum(2 * fast, upperProduct(length, acceleration)));
  const near = Math.max(upperSum(travel, distance), options?.least ?? 0);
  if (pairs.length + meets.length === 0 || !links)
    return { pairs: [], meets: [], near, poses: null };

  // Fast whole-cord AABB vs solid AABB exclusion when no rigids or meshes exist.
  // Proves zero cord-solid overlaps in O(P + S) before posing/boxing every cord link.
  if (
    one.meshes === null &&
    rigids.length === 0 &&
    meets.length === 0 &&
    solids.length > 0 &&
    one.masses.length > 0
  ) {
    const linkEnd: number = solids.length + one.masses.length + one.lengths.length;
    let maxCordReach: number = 0;
    for (let link: number = solids.length; link < linkEnd; ++link) {
      if (links.links[link]?.solids.length === 0) continue;
      if (links.faults[link] !== null) {
        maxCordReach = Infinity;
        break;
      }
      const b: number = 4 * link;
      const r: number = upperSum(
        upperHypot3(links.balls[b]!, links.balls[b + 1]!, links.balls[b + 2]!),
        links.balls[b + 3]!,
      );
      if (r > maxCordReach) maxCordReach = r;
    }
    if (maxCordReach < Infinity) {
      let cMinX: number = Infinity, cMaxX: number = -Infinity;
      let cMinY: number = Infinity, cMaxY: number = -Infinity;
      let cMinZ: number = Infinity, cMaxZ: number = -Infinity;
      const coordEnd: number = 3 * one.masses.length;
      for (let k: number = 0; k < coordEnd; k += 3) {
        const px: number = places[k]!;
        const py: number = places[k + 1]!;
        const pz: number = places[k + 2]!;
        if (px < cMinX) cMinX = px;
        if (px > cMaxX) cMaxX = px;
        if (py < cMinY) cMinY = py;
        if (py > cMaxY) cMaxY = py;
        if (pz < cMinZ) cMinZ = pz;
        if (pz > cMaxZ) cMaxZ = pz;
      }
      const halfMax: number = Number.MAX_VALUE * 0.5;
      if (
        cMinX > -halfMax && cMaxX < halfMax &&
        cMinY > -halfMax && cMaxY < halfMax &&
        cMinZ > -halfMax && cMaxZ < halfMax
      ) {
        const pad: number = upperProduct(near, 1 + WIDER);
        const totalPad: number = upperSum(maxCordReach, pad);
        const qMinX: number = lowerSum(cMinX, -totalPad);
        const qMaxX: number = upperSum(cMaxX, totalPad);
        const qMinY: number = lowerSum(cMinY, -totalPad);
        const qMaxY: number = upperSum(cMaxY, totalPad);
        const qMinZ: number = lowerSum(cMinZ, -totalPad);
        const qMaxZ: number = upperSum(cMaxZ, totalPad);
        const solidPose: Float64Array = new Float64Array(7);
        const solidMid: Float64Array = new Float64Array(3);
        const solidBox: Float64Array = new Float64Array(6);
        let anySolidNear: boolean = false;
        for (let s: number = 0; s < solids.length; ++s) {
          if (links.links[s]?.solids.length === 0) continue;
          if (links.faults[s] !== null) {
            anySolidNear = true;
            break;
          }
          placeMove(one.movers[one.carriers[s]!]!.move, second, solidPose, 0);
          const radius: number = upperSum(links.balls[4 * s + 3]!, solids[s]!.clearance);
          writeBallBox(solidPose, 0, links.balls, 4 * s, radius, solidMid, solidBox, 0);
          if (
            solidBox[0]! <= qMaxX && solidBox[3]! >= qMinX &&
            solidBox[1]! <= qMaxY && solidBox[4]! >= qMinY &&
            solidBox[2]! <= qMaxZ && solidBox[5]! >= qMinZ
          ) {
            anySolidNear = true;
            break;
          }
        }
        if (!anySolidNear)
          return { pairs: [], meets: [], near, poses: null };
      }
    }
  }

  const poses: Float64Array = placeLooseLinks(
    one,
    places,
    states,
    second,
    options?.roots,
  );
  let close: readonly ILoosePair[];
  let nearMeets: typeof meets;
  let coverage: number = near;
  const releaseBoxes = one.work?.reserve(6 * (solids.length + one.masses.length + one.lengths.length) * Float64Array.BYTES_PER_ELEMENT);
  let releaseWide: (() => void) | undefined;
  try {
    const boxes: Float64Array = boundLooseLinks(
      one,
      places,
      states,
      second,
      poses,
    );
    releaseWide = one.work?.reserve(boxes.byteLength);
    const wide: Float64Array = new Float64Array(boxes.length);
    // The initial prediction only schedules candidates. Keep the measured
    // lower gap to omitted nodes for the subsequent actual-motion check.
    // That check and the retry always request the full common distance.
    const local = fast > 0 && frames.length === solids.length &&
      pairs.length + meets.length > 1 && !options?.least;
    const omitted = local ? { source: boxes, gap: near } : undefined;
    const floor = upperSum(distance, upperProduct(length, upperProduct(length, acceleration)));
    function pointSpeed(point: number): number {
      const i = 3 * point;
      return upperHypot3(speeds[i]!, speeds[i + 1]!, speeds[i + 2]!);
    }
    function boxSpeed(index: number): number {
      if (index < solids.length) {
        const frame = frames[index]!;
        const at = 4 * index;
        const { balls } = links!;
        const radius = balls[at + 3]!;
        if (!(radius < Infinity)) return Infinity;
        const arm = upperSum(radius, upperHypot3(balls[at]!, balls[at + 1]!, balls[at + 2]!));
        return upperSum(upperHypot3(frame[12]!, frame[13]!, frame[14]!),
          upperProduct(arm, upperHypot3(frame[15]!, frame[16]!, frame[17]!)));
      }
      const item = index - solids.length;
      if (item < one.masses.length) return pointSpeed(item);
      const piece = 2 * (item - one.masses.length);
      return Math.max(pointSpeed(one.pieces[piece]!), pointSpeed(one.pieces[piece + 1]!));
    }
    if (local) one.work?.debit("operations", boxes.length / 6);
    for (let k: number = 0; k < boxes.length; k += 6) {
      if (boxes[k]! > boxes[k + 3]!) {
        wide.fill(Infinity, k, k + 3);
        wide.fill(-Infinity, k + 3, k + 6);
        continue;
      }
      const radius = local ? Math.min(near, upperSum(floor, upperProduct(2 * length, boxSpeed(k / 6)))) : near;
      const pad = upperProduct(radius >= 0 ? radius : near, 1 + WIDER);
      for (let axis = k; axis < k + 3; ++axis) {
        wide[axis] = lowerSum(boxes[axis]!, -pad);
        wide[axis + 3] = upperSum(boxes[axis + 3]!, pad);
      }
    }
    const around: Float64Array = (local ? wide : boxes).subarray(0, 6 * solids.length);
    const tree: IBoxTree = fitBoxTree(solidTreeCache ?? { tree: null }, around, one.storage);
    function select<T extends ILoosePair | ILooseMeet>(list: readonly T[]): readonly T[] {
      if (!list.length) return list;
      const cache = one.trees
        ? (one.trees.candidates ??= new WeakMap<readonly object[], ReadonlyMap<number, ReadonlyMap<number, number[]>>>())
        : undefined;
      let rows = cache?.get(list);
      if (!rows) {
        const built = new Map<number, Map<number, number[]>>();
        one.work?.debit("operations", list.length);
        for (const [index, pair] of list.entries()) {
          const box = "item" in pair ? solids.length + pair.item : pair.a;
          const solid = "solid" in pair ? pair.solid : pair.b;
          let row = built.get(box);
          if (!row) {
            row = new Map();
            built.set(box, row);
          }
          const at = row.get(solid);
          if (at) at.push(index);
          else row.set(solid, [index]);
        }
        rows = built;
        cache?.set(list, rows);
      }
      const kept: number[] = [];
      for (const [box, row] of rows) {
        const found = findBoxes(tree, around, wide, box, 0, one.work, omitted);
        if (found.length) one.work?.debit("operations", found.length);
        for (const solid of found) {
          const positions = row.get(solid);
          if (positions) for (const index of positions) kept.push(index);
        }
      }
      if (kept.length === list.length) return list;
      // Different solids can be interleaved in declaration order.
      kept.sort((a, b) => {
        one.work?.debit("operations");
        return a - b;
      });
      return kept.map((index) => list[index]!);
    }
    close = select(pairs);
    nearMeets = select(meets);
    if (omitted) coverage = omitted.gap;
  } finally {
    try {
      releaseWide?.();
    } finally {
      releaseBoxes?.();
    }
  }
  const read = readPairs(one, close, places, states, second, near, poses);
  return {
    pairs: close.flatMap((pair, index) => (read[index]!.near < near
      ? [{ pair, gap: read[index]!.near }]
      : [])),
    meets: searched
      ? followGaps(one, searched, nearMeets, poses, near)
      : readMeetGaps(one, nearMeets, poses, near),
    near: coverage,
    poses,
  };
}

/** What may meet in a step. */
interface INears {
  /** Points and pieces of cords with a lower distance bound for the passage check. */
  readonly pairs: readonly { readonly pair: ILoosePair; readonly gap: number }[];

  /** Solids of rigid bodies with others. */
  readonly meets: readonly ILooseGap[];

  /** Lower distance to both broad and narrow rejections, including after a mesh correction. */
  readonly near: number;

  /** Where everything is that has a distance, or `null` where nothing was asked for. */
  readonly poses: Float64Array | null;
}
