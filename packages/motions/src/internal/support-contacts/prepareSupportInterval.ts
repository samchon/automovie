import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_STEP } from "../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { prepareLowerHumanPosture } from "../body-kinematics/prepareLowerHumanPosture";
import { prepareSupportHeldFrames } from "../body-kinematics/prepareSupportHeldFrames";
import { prepareSupportHeldLegs } from "../body-kinematics/prepareSupportHeldLegs";
import { prepareHumanColliderMinima } from "../collider-placement/bounds/prepareHumanColliderMinima";
import type { IPrepareSupportHeldFramesHeldFrames } from "../locomotion/IPrepareSupportHeldFramesHeldFrames";
import type { IPrepareSupportHeldLegsReader } from "../locomotion/IPrepareSupportHeldLegsReader";
import { prepareHumanFloorRestHeight } from "../floor-support/prepareHumanFloorRestHeight";
import type { IPrepareSupportHeldFramesHeld } from "../locomotion/IPrepareSupportHeldFramesHeld";
import type { IPrepareSupportLiftTrajectoryTrajectory } from "../locomotion/IPrepareSupportLiftTrajectoryTrajectory";
import type { ISupportInterval } from "../locomotion/ISupportInterval";
import { PREPARE_SUPPORT_HELD_FRAMES_LIMBS } from "../locomotion/PREPARE_SUPPORT_HELD_FRAMES_LIMBS";
import type { PrepareSupportHeldFramesSocket } from "../locomotion/PrepareSupportHeldFramesSocket";
import type { PrepareSupportIntervalMaterial } from "../locomotion/PrepareSupportIntervalMaterial";
import { prepareSupportKeyBlended } from "../locomotion/prepareSupportKeyBlended";
import { prepareSupportLiftTrajectory } from "../locomotion/prepareSupportLiftTrajectory";
import { prepareHumanSampledTrajectory } from "../posture-curves/sampling/prepareHumanSampledTrajectory";
import type { prepareSupportStationInterval } from "../stationing/prepareSupportStationInterval";
import type { Floor } from "./Floor";
import type { IKey } from "./IKey";
import type { IPinned } from "./IPinned";
import type { ISupportContactPlaced } from "./ISupportContactPlaced";
import type { Point } from "./Point";
import type { SupportContactForm } from "./SupportContactForm";
import type { SupportContactPlace } from "./SupportContactPlace";
import { heldLimbs } from "./heldLimbs";
import { observedPoint } from "./observedPoint";
import { preparePinned } from "./preparePinned";
import { prepareSupportContactForm } from "./prepareSupportContactForm";
import { resting } from "./resting";
import { supportContactsByIdentity } from "./supportContactsByIdentity";

/**
 * Prepare one support interval: the joint blend between its two keys, the root
 * translation that keeps its common knee or trunk contact, or the first common
 * hand or foot contact, on its achieved point, the floor bound, and an analytic
 * two-bone fit of every hand and foot both keys hold, so no held contact slides
 * while the body moves, each on the trajectory of swivel the two keys hold it at
 * (`prepareSupportHeldFrames`), so it meets each key as the key holds it.
 *
 * For stationary-material intervals, compiles the bounded 3D root path (pin
 * shift, elevated-foot lowering, floor collider clearance and held-leg lift)
 * once in preparation via AutoKnots (`prepareHumanSampledTrajectory`) so
 * default-projection `time(t)` sampling performs O(1) curve evaluation with
 * zero FK and zero collider minima. Identical repeated transitions within one
 * plan reuse their prepared interval.
 */
export function prepareSupportInterval(
  body: IAutoMovieMotionHumanBody,
  socket?: PrepareSupportHeldFramesSocket,
  bind?: PrepareSupportIntervalMaterial,
  floor: Floor = prepareHumanFloorRestHeight(body),
  station?: ReturnType<typeof prepareSupportStationInterval>,
  keys?: readonly IKey[],
): (a: IKey, b: IKey, place: SupportContactPlace) => IAutoMovieResult<ISupportInterval, IAutoMovieMotionError, null> {
  const demand: Set<AutoMovieHumanLimb> = new Set<AutoMovieHumanLimb>();
  // The plan fixes the chain sets up front. A standalone interval can
  // instead select its single reader directly from the actual held frames.
  const readers: (IPrepareSupportHeldLegsReader | null)[] = [];
  if (keys !== undefined) {
    const sets: Set<number> = new Set<number>();
    for (let i: number = 0; i < Math.max(1, keys.length - 1); ++i) {
      const next: ReturnType<typeof supportContactsByIdentity> =
        supportContactsByIdentity(keys[Math.min(i + 1, keys.length - 1)]!.contacts);
      let mask: number = 0;
      for (const { part, identity, limb } of keys[i]!.contacts)
        if (next[identity] !== undefined && (part.endsWith("Foot") || part.endsWith("Hand"))) {
          const chain: AutoMovieHumanLimb = PREPARE_SUPPORT_HELD_FRAMES_LIMBS[limb]!.limb;
          demand.add(chain);
          if (chain === "leftLeg") mask |= 1;
          if (chain === "rightLeg") mask |= 2;
        }
      if (mask !== 0) sets.add(mask);
    }
    for (const mask of sets)
      readers[mask] = prepareSupportHeldLegs(body,
        PREPARE_SUPPORT_HELD_FRAMES_LIMBS.filter(({ limb }): boolean =>
          (limb === "leftLeg" && (mask & 1) !== 0) ||
          (limb === "rightLeg" && (mask & 2) !== 0),
        ).map((limb) => ({ limb })),
      );
  }
  const framesOf: ReturnType<typeof prepareSupportHeldFrames> =
    prepareSupportHeldFrames(body, socket, keys === undefined ? undefined : demand);
  function legsOf(frames: readonly IPrepareSupportHeldFramesHeldFrames[]): IPrepareSupportHeldLegsReader | null {
    let mask: number = 0;
    for (const { limb } of frames)
      if (limb.limb === "leftLeg") mask |= 1;
      else if (limb.limb === "rightLeg") mask |= 2;
    if (mask === 0) return null;
    return keys === undefined ? prepareSupportHeldLegs(body, frames) : readers[mask]!;
  }
  const lower: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture = prepareLowerHumanPosture(body)();
  const form: SupportContactForm = prepareSupportContactForm(body, false);
  const minima: (bones: IAutoMovieResolvedBones) => number[] =
    prepareHumanColliderMinima(body);
  const posedByBone: Map<
    AutoMovieHumanoidBone,
    (
      posture: IAutoMovieMotionHumanPosture,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ) => IAutoMovieResolvedBones
  > = new Map();
  const project: IAutoMovieMotionHumanPosture.Projection = body.projection;
  const legLowest: WeakMap<
    IPrepareSupportHeldLegsReader,
    Map<IAutoMovieMotionHumanPosture, number>
  > = new WeakMap();
  const legSeeds: WeakMap<
    IPrepareSupportHeldLegsReader,
    Map<
      IAutoMovieMotionHumanPosture,
      IAutoMovieMotionHumanResolveHumanPosture.INear
    >
  > = new WeakMap();
  const preparedRepeats: Array<{
    a: IAutoMovieMotionHumanPosture;
    b: IAutoMovieMotionHumanPosture;
    signature: string;
    interval: ISupportInterval;
  }> = [];

  /**
   * Adaptive piecewise-linear curve over [0, 1] for smooth non-zero-slope
   * root paths (`w` is already minimum-jerk eased by `resting()`). Unlike
   * zero-endpoint-slope minimum-jerk knots, linear segments approximate
   * smooth linear/arc root motion within film tolerance (1 mm) in 3-5 samples
   * instead of subdividing to 24 Hz near both endpoints.
   */
  function sampleAdaptiveLinear(
    sample: (w: number) => readonly number[],
    tolerance: number,
    minStep: number,
  ): (w: number) => readonly number[] {
    const u0: readonly number[] = sample(0);
    const u1: readonly number[] = sample(1);
    const dim: number = u0.length;
    const knots: Array<{ w: number; v: readonly number[] }> = [
      { w: 0, v: u0 },
    ];
    function subdivide(
      wa: number,
      va: readonly number[],
      wb: number,
      vb: readonly number[],
    ): void {
      const wm: number = 0.5 * (wa + wb);
      const vm: readonly number[] = sample(wm);
      let worst: number = 0;
      for (let d: number = 0; d < dim; ++d) {
        const err: number = Math.abs(vm[d]! - 0.5 * (va[d]! + vb[d]!));
        if (err > worst) worst = err;
      }
      if (worst > tolerance && wb - wa > minStep * 2) {
        subdivide(wa, va, wm, vm);
        knots.push({ w: wm, v: vm });
        subdivide(wm, vm, wb, vb);
      } else if (worst > tolerance * 0.25) {
        knots.push({ w: wm, v: vm });
      }
    }
    subdivide(0, u0, 1, u1);
    knots.push({ w: 1, v: u1 });
    return (w: number): readonly number[] => {
      if (w <= 0) return knots[0]!.v;
      if (w >= 1) return knots[knots.length - 1]!.v;
      let lo: number = 0;
      let hi: number = knots.length - 1;
      while (hi - lo > 1) {
        const mid: number = (lo + hi) >> 1;
        if (knots[mid]!.w <= w) lo = mid;
        else hi = mid;
      }
      const aKnot = knots[lo]!;
      const bKnot = knots[hi]!;
      const f: number = (w - aKnot.w) / (bKnot.w - aKnot.w);
      const out: number[] = new Array<number>(dim);
      for (let d: number = 0; d < dim; ++d)
        out[d] = aKnot.v[d]! + (bKnot.v[d]! - aKnot.v[d]!) * f;
      return out;
    };
  }

  return (a: IKey, b: IKey, place: SupportContactPlace): IAutoMovieResult<ISupportInterval, IAutoMovieMotionError, null> => {
    const arriving: ReturnType<typeof supportContactsByIdentity> =
      supportContactsByIdentity(b.contacts);
    const common: readonly ISupportContactPlaced[] = a.contacts.filter(
      ({ identity }: ISupportContactPlaced): boolean =>
        arriving[identity] !== undefined,
    );
    // The arm and leg endpoints have their own late IK. Give the root to
    // contacts such as a knee or a seat that cannot use that endpoint fit.
    const pin: ISupportContactPlaced | undefined =
      common.find(
        (contact: ISupportContactPlaced): boolean =>
          !contact.part.endsWith("Foot") && !contact.part.endsWith("Hand"),
      ) ?? common[0];
    const span: number = b.time - a.time;
    const hasMaterial: boolean =
      bind !== undefined &&
      ((pin !== undefined && bind(pin) !== undefined) ||
        common.some((contact: ISupportContactPlaced): boolean => bind(contact) !== undefined));

    // A stationary hold on unchanged stationary supports needs no pin sweep,
    // no held-leg swivel search, and no lift trajectory.
    if (a.posture === b.posture && !hasMaterial) {
      const low: number = floor(a.posture, project);
      const held: IAutoMovieMotionHumanPosture =
        low > a.posture.root.y
          ? { ...a.posture, root: { ...a.posture.root, y: low } }
          : a.posture;
      return { success: true, value: { write: (): IAutoMovieMotionHumanPosture => held } };
    }

    if (pin === undefined) {
      const blend: (w: number) => IAutoMovieMotionHumanPosture =
        prepareSupportKeyBlended(body, a.posture, b.posture);
      const exact = (
        w: number,
        _t: number,
        projection?: IAutoMovieMotionHumanPosture.Projection,
      ): IAutoMovieMotionHumanPosture => {
        const shaped: IAutoMovieMotionHumanPosture = blend(w);
        return {
          ...shaped,
          root: {
            ...shaped.root,
            y: Math.max(
              shaped.root.y,
              floor(shaped, projection ?? project),
            ),
          },
        };
      };
      const filmStep: number = 1 / 24;
      const step: number = filmStep / Math.max(span, filmStep);
      const rootY: (w: number) => number[] = prepareHumanSampledTrajectory({
        start: 0,
        end: 1,
        sample: (w: number): readonly number[] => [exact(w, a.time + w * span, project).root.y],
        tolerance: { kind: "absolute", absolute: AutoMovieEngineFilmTolerance.REFINEMENT / 2 },
        step,
      });
      const write = (
        w: number,
        t: number,
        projection?: IAutoMovieMotionHumanPosture.Projection,
      ): IAutoMovieMotionHumanPosture => {
        if ((projection ?? project) !== project) return exact(w, t, projection);
        const shaped: IAutoMovieMotionHumanPosture = blend(w);
        return { ...shaped, root: { ...shaped.root, y: rootY(w)[0]! } };
      };
      return { success: true, value: resting(a, b, write) };
    }

    const aimed: Point = observedPoint(place, pin);
    const repeatSignature: string | undefined =
      !hasMaterial && station === undefined
        ? `${pin.identity}|${common.map((c) => c.identity).join(",")}|${span}|${aimed === null ? "" : `${aimed.x},${aimed.y},${aimed.z}`}`
        : undefined;
    if (repeatSignature !== undefined) {
      const existing = preparedRepeats.find(
        (entry): boolean =>
          entry.a === a.posture && entry.b === b.posture && entry.signature === repeatSignature,
      );
      if (existing !== undefined) return { success: true, value: existing.interval };
    }

    const blend: (w: number) => IAutoMovieMotionHumanPosture =
      prepareSupportKeyBlended(body, a.posture, b.posture);
    const pinned: IPinned = preparePinned(
      body,
      { blend, floor, lower, bind, framesOf, legsOf, form, minima, posedByBone, legLowest, legSeeds },
      a,
      b,
      pin,
      aimed,
      heldLimbs(common).map(
        (contact: ISupportContactPlaced): IPrepareSupportHeldFramesHeld => ({
          limb: PREPARE_SUPPORT_HELD_FRAMES_LIMBS[contact.limb]!,
          contact,
          at: contact === pin ? aimed : observedPoint(place, contact),
        }),
      ),
    );
    const filmStep: number = 1 / 24;
    const step: number =
      pinned.material
        ? HUMAN_ARM_TRAJECTORY_STEP / Math.max(span, HUMAN_ARM_TRAJECTORY_STEP)
        : filmStep / Math.max(span, filmStep);

    // For stationary-material intervals, compile the bounded 3D root path
    // and held-leg lift separately once during preparation at film refinement
    // tolerance using adaptive piecewise-linear subdivision (3-5 samples per
    // smooth arc instead of 24-35 zero-slope quintic subdivisions) so
    // default-projection `time(t)` reads run in O(1) with zero FK/colliders.
    if (!pinned.material && pinned.sample !== undefined) {
      const sampleAt = pinned.sample;
      const rootCurve: (w: number) => readonly number[] = sampleAdaptiveLinear(
        (w: number): readonly number[] => {
          const bounded: IAutoMovieMotionHumanPosture = pinned.placed(
            w,
            a.time + w * span,
            project,
          );
          return [bounded.root.x, bounded.root.y, bounded.root.z];
        },
        AutoMovieEngineFilmTolerance.REFINEMENT,
        step,
      );
      const liftCurve: ((w: number) => readonly number[]) | undefined =
        pinned.lift === undefined
          ? undefined
          : sampleAdaptiveLinear(
              (w: number): readonly number[] => {
                const root: readonly number[] = rootCurve(w);
                const preplaced: IAutoMovieMotionHumanPosture = sampleAt(w, {
                  x: root[0]!,
                  y: root[1]!,
                  z: root[2]!,
                });
                return [pinned.lift!(w, preplaced)];
              },
              AutoMovieEngineFilmTolerance.REFINEMENT,
              step,
            );
      let fallbackLifts: IPrepareSupportLiftTrajectoryTrajectory | undefined;
      const write = (
        w: number,
        t: number,
        projection?: IAutoMovieMotionHumanPosture.Projection,
      ): IAutoMovieMotionHumanPosture => {
        if ((projection ?? project) === project) {
          const root: readonly number[] = rootCurve(w);
          const rise: number = liftCurve === undefined ? 0 : liftCurve(w)[0]!;
          return sampleAt(w, { x: root[0]!, y: root[1]! + rise, z: root[2]! });
        }
        const bounded: IAutoMovieMotionHumanPosture = pinned.placed(w, t, projection!);
        if (pinned.lift === undefined) return bounded;
        fallbackLifts ??= prepareSupportLiftTrajectory(step, pinned.lift);
        return {
          ...bounded,
          root: { ...bounded.root, y: bounded.root.y + fallbackLifts.read(w) },
        };
      };
      const observed: ReturnType<ReturnType<typeof prepareSupportStationInterval>> =
        station === undefined
          ? { success: true, value: write }
          : station(a, b, common, place, write);
      if (!observed.success) return observed;
      const interval: ISupportInterval = resting(a, b, observed.value);
      if (repeatSignature !== undefined)
        preparedRepeats.push({ a: a.posture, b: b.posture, signature: repeatSignature, interval });
      return { ...observed, value: interval };
    }

    const lifts: IPrepareSupportLiftTrajectoryTrajectory | undefined =
      pinned.lift === undefined
        ? undefined
        : prepareSupportLiftTrajectory(step, pinned.lift);
    // Material travels on the action clock, not on the eased pose share.
    const ratioAt: (w: number, t: number) => number =
      !pinned.material || span <= 0
        ? (w: number): number => w
        : (_w: number, t: number): number => (t - a.time) / span;
    const write = (
      w: number,
      t: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const bounded: IAutoMovieMotionHumanPosture = pinned.placed(
        w,
        t,
        projection ?? project,
      );
      return lifts === undefined
        ? bounded
        : {
            ...bounded,
            root: {
              ...bounded.root,
              y: bounded.root.y + lifts.read(ratioAt(w, t)),
            },
          };
    };
    const observed: ReturnType<ReturnType<typeof prepareSupportStationInterval>> = station === undefined || a.posture === b.posture
      ? { success: true, value: write }
      : station(a, b, common, place, write);
    if (!observed.success) return observed;
    return {
      ...observed,
      value: pinned.material ? { write: observed.value } : resting(a, b, observed.value),
    };
  };
}
