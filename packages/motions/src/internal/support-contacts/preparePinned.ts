import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPrepareSupportHeldFramesHeld } from "../locomotion/IPrepareSupportHeldFramesHeld";
import type { IPrepareSupportHeldFramesHeldFrames } from "../locomotion/IPrepareSupportHeldFramesHeldFrames";
import type { IPrepareSupportHeldLegsReader } from "../locomotion/IPrepareSupportHeldLegsReader";
import type { PrepareSupportIntervalSite } from "../locomotion/PrepareSupportIntervalSite";
import { SUPPORT_NO_SITES } from "../locomotion/SUPPORT_NO_SITES";
import type { IHeldGoal } from "./IHeldGoal";
import type { IKey } from "./IKey";
import type { IMaterial } from "./IMaterial";
import type { IPinned } from "./IPinned";
import type { IPoint } from "./IPoint";
import type { IShared } from "./IShared";
import type { ISupportContactPlaced } from "./ISupportContactPlaced";
import type { ISupportPinFloor } from "./ISupportPinFloor";
import { LIFTS } from "./LIFTS";
import type { Point } from "./Point";
import { SINK } from "./SINK";
import { prepareHeldGoal } from "./prepareHeldGoal";
import { prepareRetainedPoint } from "./prepareRetainedPoint";
import { prepareSupportContactPoints } from "./prepareSupportContactPoints";
import { prepareSupportPinFloor } from "./prepareSupportPinFloor";

/**
 * The pin, retained-limb frames and lift of an interval with a pin: its bounded
 * posture at a share and, where it holds a leg, the exact lift at a ratio of the
 * interval.
 *
 * The bounded posture at a share is the blend, the pin carried from where the
 * key before achieved it to where the key after does (so the trajectory meets
 * each key's own posture at its ends), each held hand or foot where the keys
 * hold it, fitted by the limb's own chain, and the floor bound.
 */
export function preparePinned(
  body: IAutoMovieMotionHumanBody,
  {
    blend,
    floor,
    lower,
    bind,
    framesOf,
    legsOf,
    form,
    minima,
    posedByBone,
    hipBones,
    pinFloorCache,
    legLowest,
    legSeeds,
  }: IShared,
  a: IKey,
  b: IKey,
  pin: ISupportContactPlaced,
  aimed: Point,
  limbs: readonly IPrepareSupportHeldFramesHeld[],
): IPinned {
  const project: IAutoMovieMotionHumanPosture.Projection = body.projection;
  const pinFloor: (
    posture: IAutoMovieMotionHumanPosture,
    projection: IAutoMovieMotionHumanPosture.Projection,
  ) => ISupportPinFloor = prepareSupportPinFloor(
    body,
    pin,
    aimed,
    form,
    minima,
    posedByBone,
  );
  const pinKey: string = `${pin.identity}|${aimed === null ? "" : `${aimed.x},${aimed.y},${aimed.z}`}`;
  function readPinFloor(posture: IAutoMovieMotionHumanPosture): ISupportPinFloor {
    if (pinFloorCache === undefined) return pinFloor(posture, project);
    let byPosture: Map<IAutoMovieMotionHumanPosture, ISupportPinFloor> | undefined =
      pinFloorCache.get(pinKey);
    if (byPosture === undefined) {
      byPosture = new Map();
      pinFloorCache.set(pinKey, byPosture);
    }
    const cached: ISupportPinFloor | undefined = byPosture.get(posture);
    if (cached !== undefined) return cached;
    const value: ISupportPinFloor = pinFloor(posture, project);
    byPosture.set(posture, value);
    return value;
  }
  const point: ReturnType<typeof prepareSupportContactPoints> =
    prepareSupportContactPoints(body, [{ contact: pin, at: aimed }]);
  // The material each contact binds, the pin's first and then each held
  // limb's; each distinct one takes the slot of its first naming.
  const bound: readonly (PrepareSupportIntervalSite | undefined)[] = [
    bind?.(pin),
    ...limbs.map(
      ({
        contact,
      }: IPrepareSupportHeldFramesHeld): PrepareSupportIntervalSite | undefined =>
        bind?.(contact),
    ),
  ];
  const sites: PrepareSupportIntervalSite[] = [];
  const materials: readonly (IMaterial | undefined)[] = bound.map(
    (at: PrepareSupportIntervalSite | undefined): IMaterial | undefined => {
      if (at === undefined) return undefined;
      let index: number = 0;
      while (index < sites.length && sites[index] !== at) ++index;
      if (index === sites.length) sites.push(at);
      return { index, endpoints: [at(a.time), at(b.time)] };
    },
  );
  const sitesAt: (t: number) => readonly IAutoMovieRigidTransform[] =
    sites.length === 0
      ? (): readonly IAutoMovieRigidTransform[] => SUPPORT_NO_SITES
      : (t: number): readonly IAutoMovieRigidTransform[] =>
          sites.map((site) => site(t));
  const pinFloorA: ISupportPinFloor = readPinFloor(a.posture);
  const pinFloorB: ISupportPinFloor =
    a.posture === b.posture ? pinFloorA : readPinFloor(b.posture);
  const pinAt: IPoint = prepareRetainedPoint(
    [pinFloorA.point, pinFloorB.point],
    materials[0],
  );
  const frames: readonly IPrepareSupportHeldFramesHeldFrames[] = framesOf(
    a.posture,
    b.posture,
    limbs,
  );
  const goals: readonly IHeldGoal[] = frames.map(
    (frame: IPrepareSupportHeldFramesHeldFrames, i: number): IHeldGoal => ({
      written: frame.limb.written,
      goal: prepareHeldGoal(frame, materials[i + 1]),
    }),
  );
  // The hand pin can carry the hip above a raised foot's reachable
  // height between keys. Retain the target and limit the hip first.
  const elevated: boolean = frames.some(
    ({ elevated, limb }: IPrepareSupportHeldFramesHeldFrames): boolean =>
      elevated && limb.foot,
  );
  const material: boolean = sites.length !== 0;
  const endpoints: IPinned["endpoints"] =
    material || elevated
      ? undefined
      : [
          [
            a.posture.root.x,
            Math.max(a.posture.root.y, pinFloorA.floor),
            a.posture.root.z,
          ],
          [
            b.posture.root.x,
            Math.max(b.posture.root.y, pinFloorB.floor),
            b.posture.root.z,
          ],
        ];
  const sample: IPinned["sample"] = material
    ? undefined
    : (s: number, root: IAutoMovieVector3): IAutoMovieMotionHumanPosture => {
        const blended: IAutoMovieMotionHumanPosture = blend(s);
        return {
          ...blended,
          root,
          limbs: goals.reduce(
            (
              all: IAutoMovieMotionHumanPosture["limbs"],
              { written, goal }: IHeldGoal,
            ): IAutoMovieMotionHumanPosture["limbs"] =>
              written(all, goal(s, SUPPORT_NO_SITES)),
            { ...blended.limbs },
          ),
        };
      };
  const placed: IPinned["placed"] = (s, t, projection) => {
    const blended: IAutoMovieMotionHumanPosture = blend(s);
    const fused: ISupportPinFloor | undefined =
      projection === project ? pinFloor(blended, projection) : undefined;
    const now: IAutoMovieVector3 =
      fused === undefined ? point(blended)[0]! : fused.point;
    const here: readonly IAutoMovieRigidTransform[] = sitesAt(t);
    const at: IAutoMovieVector3 = pinAt(s, here);
    const moved: IAutoMovieMotionHumanPosture = {
      ...blended,
      root: {
        x: blended.root.x + at.x - now.x,
        y: blended.root.y + at.y - now.y,
        z: blended.root.z + at.z - now.z,
      },
      limbs: goals.reduce(
        (
          all: IAutoMovieMotionHumanPosture["limbs"],
          { written, goal }: IHeldGoal,
        ): IAutoMovieMotionHumanPosture["limbs"] =>
          written(all, goal(s, here)),
        { ...blended.limbs },
      ),
    };
    const reachable: IAutoMovieMotionHumanPosture = elevated
      ? lower(moved)
      : moved;
    const low: number =
      reachable === moved
        ? (fused?.floor ?? floor(moved, projection))
        : floor(reachable, projection);
    return {
      ...reachable,
      root: { ...reachable.root, y: Math.max(reachable.root.y, low) },
    };
  };
  // The floor bound reads the blend, but a held leg is shown as its goal
  // fits it: with its foot planted, a lower hip folds the knee toward the
  // floor and can carry the shin through it. Only the held legs' own
  // chains are read, at the bounded root and again after each lift, until
  // their lowest collider is clear (raising the hip with the foot planted
  // raises the knee, so the reading only rises with the root).
  const chains: IPrepareSupportHeldLegsReader | null = legsOf(frames);
  if (chains === null)
    return {
      placed,
      ...(sample === undefined ? {} : { sample }),
      ...(endpoints === undefined ? {} : { endpoints }),
      material,
      lift: undefined,
    };
  const heldLegSides: readonly ("left" | "right")[] = frames.flatMap(
    ({ limb }: IPrepareSupportHeldFramesHeldFrames): ("left" | "right")[] =>
      limb.limb === "leftLeg"
        ? ["left"]
        : limb.limb === "rightLeg"
          ? ["right"]
          : [],
  );
  const thigh: number = body.measure.thigh;
  const shank: number = body.measure.shank;
  const shankClearance: number = body.measure.shankRadius + 0.035;
  /**
   * Closed-form two-bone knee height along the held leg's authored bend plane:
   * when the analytic knee joint already clears the floor by a full shank
   * radius + safety margin, held-leg IK cannot push the shin below the floor,
   * so swivel seed sweeps and per-midpoint IK refits are skipped completely.
   */
  function kneesGuaranteedClear(posture: IAutoMovieMotionHumanPosture): boolean {
    if (hipBones === undefined || elevated || material) return false;
    const bones: IAutoMovieResolvedBones = hipBones(
      { ...posture, limbs: {} },
      project,
    );
    for (const side of heldLegSides) {
      const legGoal = posture.limbs[`${side}Leg`];
      if (legGoal === undefined) return false;
      const hip: IAutoMovieVector3 =
        bones[AutoMovieEngineBoneIndex[`${side}UpperLeg`]]!.worldPosition;
      const ankle: IAutoMovieVector3 = legGoal.point;
      const dx: number = ankle.x - hip.x;
      const dy: number = ankle.y - hip.y;
      const dz: number = ankle.z - hip.z;
      const d: number = Math.hypot(dx, dy, dz);
      if (d <= 1e-4) return false;
      const ux: number = dx / d;
      const uy: number = dy / d;
      const uz: number = dz / d;
      const proj: number = Math.max(
        -thigh,
        Math.min(thigh, (d * d + thigh * thigh - shank * shank) / (2 * d)),
      );
      const hPerp: number = Math.sqrt(Math.max(0, thigh * thigh - proj * proj));
      let yKnee: number = hip.y + proj * uy - hPerp;
      if (legGoal.bend !== undefined) {
        const bx: number = legGoal.bend.x - hip.x;
        const by: number = legGoal.bend.y - hip.y;
        const bz: number = legGoal.bend.z - hip.z;
        const dotB: number = bx * ux + by * uy + bz * uz;
        const px: number = bx - dotB * ux;
        const py: number = by - dotB * uy;
        const pz: number = bz - dotB * uz;
        const pLen: number = Math.hypot(px, py, pz);
        if (pLen > 1e-4) yKnee = hip.y + proj * uy + (hPerp * py) / pLen;
      }
      if (yKnee <= shankClearance) return false;
    }
    return true;
  }
  // The keys' own held legs may rest within the fit's tolerance under the
  // floor; the bound is theirs carried between them, so the trajectory meets
  // each key as it is instead of lifting it at its instant.
  function readLowest(posture: IAutoMovieMotionHumanPosture): number {
    let byPosture: Map<IAutoMovieMotionHumanPosture, number> | undefined =
      legLowest?.get(chains!);
    if (legLowest !== undefined && byPosture === undefined) {
      byPosture = new Map();
      legLowest.set(chains!, byPosture);
    }
    const cached: number | undefined = byPosture?.get(posture);
    if (cached !== undefined) return cached;
    const value: number = Math.min(0, chains!.lowest(posture));
    byPosture?.set(posture, value);
    return value;
  }
  function readSeeds(
    keyPosture: IAutoMovieMotionHumanPosture,
    s: number,
    t: number,
  ): IAutoMovieMotionHumanResolveHumanPosture.INear {
    if (material) return chains!.seeds(placed(s, t, project));
    let byPosture:
      | Map<
          IAutoMovieMotionHumanPosture,
          IAutoMovieMotionHumanResolveHumanPosture.INear
        >
      | undefined = legSeeds?.get(chains!);
    if (legSeeds !== undefined && byPosture === undefined) {
      byPosture = new Map();
      legSeeds.set(chains!, byPosture);
    }
    const cached: IAutoMovieMotionHumanResolveHumanPosture.INear | undefined =
      byPosture?.get(keyPosture);
    if (cached !== undefined) return cached;
    const value: IAutoMovieMotionHumanResolveHumanPosture.INear = chains!.seeds(
      placed(s, t, project),
    );
    byPosture?.set(keyPosture, value);
    return value;
  }
  let lazyBounds:
    | {
        reachFrom: number;
        reachTo: number;
        between: (w: number) => IAutoMovieMotionHumanResolveHumanPosture.INear;
      }
    | undefined;
  function getLazyBounds() {
    if (lazyBounds !== undefined) return lazyBounds;
    const reachFrom: number = readLowest(a.posture);
    const reachTo: number = a.posture === b.posture
      ? reachFrom
      : readLowest(b.posture);
    const from: IAutoMovieMotionHumanResolveHumanPosture.INear = readSeeds(
      a.posture,
      0,
      a.time,
    );
    const between: (w: number) => IAutoMovieMotionHumanResolveHumanPosture.INear =
      a.posture === b.posture && !material
        ? (): IAutoMovieMotionHumanResolveHumanPosture.INear => from
        : chains!.prepareBetween(from, readSeeds(b.posture, 1, b.time));
    lazyBounds = { reachFrom, reachTo, between };
    return lazyBounds;
  }
  const span: number = b.time - a.time;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return {
    placed,
    ...(sample === undefined ? {} : { sample }),
    ...(endpoints === undefined ? {} : { endpoints }),
    material,
    // The lift is planned once on the ratio and read by every sample
    // (`prepareSupportLiftTrajectory`): the held legs are fitted at its knots
    // alone, not at every displayed second. The exact lift is the held legs
    // fitted at the bounded root, continuing the ends' swivels carried by the
    // share, and the root raised by what they still sink, at most LIFTS times.
    lift: (
      ratio: number,
      preplaced?: IAutoMovieMotionHumanPosture,
    ): number => {
      // Material travels on the action clock, not on the eased pose share.
      const s: number = material ? share(ratio) : ratio;
      const start: IAutoMovieMotionHumanPosture =
        preplaced ?? placed(s, a.time + ratio * span, project);
      if (kneesGuaranteedClear(start)) return 0;
      const { reachFrom, reachTo, between } = getLazyBounds();
      const near: IAutoMovieMotionHumanResolveHumanPosture.INear = between(s);
      const allowed: number = reachFrom + (reachTo - reachFrom) * s;
      let lifted: IAutoMovieMotionHumanPosture = start;
      for (let pass: number = 0; pass < LIFTS; ++pass) {
        const low: number = chains.lowest(lifted, near);
        if (low >= allowed - SINK) break;
        lifted = {
          ...lifted,
          root: { ...lifted.root, y: lifted.root.y + allowed - low },
        };
      }
      return lifted.root.y - start.root.y;
    },
  };
}
