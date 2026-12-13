import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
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
  { blend, floor, lower, bind, framesOf, legsOf }: IShared,
  a: IKey,
  b: IKey,
  pin: ISupportContactPlaced,
  aimed: Point,
  limbs: readonly IPrepareSupportHeldFramesHeld[],
): IPinned {
  const project: IAutoMovieMotionHumanPosture.Projection = body.projection;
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
  const pinAt: IPoint = prepareRetainedPoint(
    [point(a.posture)[0]!, point(b.posture)[0]!],
    materials[0],
  );
  const pinFloor: (
    posture: IAutoMovieMotionHumanPosture,
    projection: IAutoMovieMotionHumanPosture.Projection,
  ) => ISupportPinFloor = prepareSupportPinFloor(body, pin, aimed);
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
  if (chains === null) return { placed, material, lift: undefined };
  // The keys' own held legs may rest within the fit's tolerance under the
  // floor; the bound is theirs carried between them, so the trajectory meets
  // each key as it is instead of lifting it at its instant.
  const reachFrom: number = Math.min(0, chains.lowest(a.posture));
  const reachTo: number = a.posture === b.posture ? reachFrom : Math.min(0, chains.lowest(b.posture));
  // The held legs' fits at the interval's two ends, swept once each; every
  // fit between them continues the fit from their swivels carried by the
  // share (IAutoMovieSwivelNear), a refinement in place of a sweep.
  const from: IAutoMovieMotionHumanResolveHumanPosture.INear = chains.seeds(placed(0, a.time, project));
  const between: (w: number) => IAutoMovieMotionHumanResolveHumanPosture.INear =
    a.posture === b.posture && !material
      ? (): IAutoMovieMotionHumanResolveHumanPosture.INear => from
      : chains.prepareBetween(from, chains.seeds(placed(1, b.time, project)));
  const span: number = b.time - a.time;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return {
    placed,
    material,
    // The lift is planned once on the ratio and read by every sample
    // (`prepareSupportLiftTrajectory`): the held legs are fitted at its knots
    // alone, not at every displayed second. The exact lift is the held legs
    // fitted at the bounded root, continuing the ends' swivels carried by the
    // share, and the root raised by what they still sink, at most LIFTS times.
    lift: (ratio: number): number => {
      // Material travels on the action clock, not on the eased pose share.
      const s: number = material ? share(ratio) : ratio;
      const start: IAutoMovieMotionHumanPosture = placed(
        s,
        a.time + ratio * span,
        project,
      );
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
