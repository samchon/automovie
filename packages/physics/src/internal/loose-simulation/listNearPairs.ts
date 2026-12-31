import { AutoMovieGeometryMath } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { STATE } from "../free-flight/STATE";
import { readPoint } from "../influence/readPoint";
import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseGap } from "./ILooseGap";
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
  const poses: Float64Array = placeLooseLinks(
    one,
    places,
    states,
    second,
    options?.roots,
  );
  let close: readonly ILoosePair[];
  let nearMeets: typeof meets;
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
    const pad = upperProduct(near, 1 + WIDER);
    for (let k: number = 0; k < boxes.length; k += 6) {
      if (boxes[k]! > boxes[k + 3]!) {
        wide.fill(Infinity, k, k + 3);
        wide.fill(-Infinity, k + 3, k + 6);
        continue;
      }
      for (let axis = k; axis < k + 3; ++axis) {
        wide[axis] = lowerSum(boxes[axis]!, -pad);
        wide[axis + 3] = upperSum(boxes[axis + 3]!, pad);
      }
    }
    const around: Float64Array = boxes.subarray(0, 6 * solids.length);
    const tree: IBoxTree = fitBoxTree(solidTreeCache ?? { tree: null }, around);
    const found: Map<number, ReadonlySet<number>> = new Map();
    /** Whether a box is near that of a solid. All solids near one box are looked up once. */
    function isNear(box: number, solid: number): boolean {
      let own: ReadonlySet<number> | undefined = found.get(box);
      if (own === undefined) {
        own = new Set(findBoxes(tree, around, wide, box));
        found.set(box, own);
      }
      return own.has(solid);
    }
    one.work?.debit("operations", pairs.length + meets.length);
    close = pairs.filter(({ item, solid }) =>
      isNear(solids.length + item, solid),
    );
    nearMeets = meets.filter(({ a, b }) => isNear(a, b));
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
    near,
    poses,
  };
}

/** What may meet in a step. */
interface INears {
  /** Points and pieces of cords with a lower distance bound for the passage check. */
  readonly pairs: readonly { readonly pair: ILoosePair; readonly gap: number }[];

  /** Solids of rigid bodies with others. */
  readonly meets: readonly ILooseGap[];

  /** Metres within which they were looked for. */
  readonly near: number;

  /** Where everything is that has a distance, or `null` where nothing was asked for. */
  readonly poses: Float64Array | null;
}
