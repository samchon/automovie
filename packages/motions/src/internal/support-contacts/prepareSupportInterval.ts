import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_STEP } from "../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { prepareBodyFloorShapes } from "../body-fit/prepareBodyFloorShapes";
import { prepareDirectPostureBones } from "../body-kinematics/prepareDirectPostureBones";
import { prepareDisplayHumanPosture } from "../body-kinematics/prepareDisplayHumanPosture";
import { prepareLowerHumanPosture } from "../body-kinematics/prepareLowerHumanPosture";
import { prepareSupportHeldLegs } from "../body-kinematics/prepareSupportHeldLegs";
import { prepareLowestHumanColliders } from "../collider-placement/bounds/prepareLowestHumanColliders";
import { prepareHumanFloorRestHeight } from "../floor-support/prepareHumanFloorRestHeight";
import type { IPrepareSupportHeldFramesHeld } from "../locomotion/IPrepareSupportHeldFramesHeld";
import type { IPrepareSupportHeldFramesHeldFrames } from "../locomotion/IPrepareSupportHeldFramesHeldFrames";
import type { IPrepareSupportHeldLegsReader } from "../locomotion/IPrepareSupportHeldLegsReader";
import type { IPrepareSupportLiftTrajectoryTrajectory } from "../locomotion/IPrepareSupportLiftTrajectoryTrajectory";
import type { ISupportInterval } from "../locomotion/ISupportInterval";
import { PREPARE_SUPPORT_HELD_FRAMES_LIMBS } from "../locomotion/PREPARE_SUPPORT_HELD_FRAMES_LIMBS";
import type { PrepareSupportHeldFramesSocket } from "../locomotion/PrepareSupportHeldFramesSocket";
import type { PrepareSupportIntervalMaterial } from "../locomotion/PrepareSupportIntervalMaterial";
import { prepareSupportKeyBlended } from "../locomotion/prepareSupportKeyBlended";
import { prepareSupportLiftTrajectory } from "../locomotion/prepareSupportLiftTrajectory";
import type { prepareSupportStationInterval } from "../stationing/prepareSupportStationInterval";
import type { Floor } from "./Floor";
import type { IKey } from "./IKey";
import type { IPinned } from "./IPinned";
import type { ISupportContactPlaced } from "./ISupportContactPlaced";
import type { ISupportPinFloor } from "./ISupportPinFloor";
import type { Point } from "./Point";
import type { SupportContactForm } from "./SupportContactForm";
import type { SupportContactPlace } from "./SupportContactPlace";
import { heldLimbs } from "./heldLimbs";
import { observedPoint } from "./observedPoint";
import { prepareCachedHeldFrames } from "./prepareCachedHeldFrames";
import { preparePinned } from "./preparePinned";
import { prepareSupportContactForm } from "./prepareSupportContactForm";
import { prepareSupportCurve } from "./prepareSupportCurve";
import { prepareSupportPinFloor } from "./prepareSupportPinFloor";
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
 * once in preparation via AutoKnots (`prepareSupportCurve`) so
 * default-projection playback reads the prepared curves with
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
  floorShapes: ReturnType<typeof prepareBodyFloorShapes> = prepareBodyFloorShapes(
    body,
  ),
): (
  a: IKey,
  b: IKey,
  place: SupportContactPlace,
) => IAutoMovieResult<ISupportInterval, IAutoMovieMotionError, null> {
  const demand: Set<AutoMovieHumanLimb> = new Set<AutoMovieHumanLimb>();
  // The plan fixes the chain sets up front. A standalone interval can
  // instead select its single reader directly from the actual held frames.
  const readers: (IPrepareSupportHeldLegsReader | null)[] = [];
  if (keys !== undefined) {
    const sets: Set<number> = new Set<number>();
    for (let i: number = 0; i < Math.max(1, keys.length - 1); ++i) {
      const next: ReturnType<typeof supportContactsByIdentity> =
        supportContactsByIdentity(
          keys[Math.min(i + 1, keys.length - 1)]!.contacts,
        );
      let mask: number = 0;
      for (const { part, identity, limb } of keys[i]!.contacts)
        if (
          next[identity] !== undefined &&
          (part.endsWith("Foot") ||
          part.endsWith("Hand"))
        ) {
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
  const framesOf: ReturnType<typeof prepareCachedHeldFrames> =
    prepareCachedHeldFrames(
      body,
      socket,
      keys === undefined ? undefined : demand,
    );
  function legsOf(
    frames: readonly IPrepareSupportHeldFramesHeldFrames[],
  ): IPrepareSupportHeldLegsReader | null {
    let mask: number = 0;
    for (const { limb } of frames)
      if (limb.limb === "leftLeg") mask |= 1;
      else if (limb.limb === "rightLeg") mask |= 2;
    if (mask === 0) return null;
    readers[mask] ??= prepareSupportHeldLegs(body, frames);
    return readers[mask];
  }
  const lower: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture = prepareLowerHumanPosture(body)();
  const form: SupportContactForm = prepareSupportContactForm(body, false);
  const segBoneIndices: readonly number[] = floorShapes.segments.map(
    ({ bone }): number => AutoMovieCoreBoneIndex[bone],
  );
  function segmentMinY(
    segIdx: number,
    bones: IAutoMovieResolvedBones,
    limit: number,
  ): number {
    const bone: IAutoMovieResolvedBone | undefined = bones[segBoneIndices[segIdx]!];
    if (bone === undefined) return Infinity;
    const py: number = bone.worldPosition.y;
    // A rigid turn preserves the furthest point's distance to the bone.
    // Keep the exact test at the boundary, including its rounding reserve.
    const segment = floorShapes.segments[segIdx]!;
    if (py - segment.extent > limit + AutoMovieCoreFilmTolerance.REFINEMENT)
      return Infinity;
    const { x: rx, y: ry, z: rz, w: rw } = bone.worldRotation;
    const rm10: number = 2 * (rx * ry + rw * rz);
    const rm11: number = 1 - 2 * (rx * rx + rz * rz);
    const rm12: number = 2 * (ry * rz - rw * rx);
    let minY: number = Infinity;
    const shapes = segment.shapes;
    for (let s: number = 0; s < shapes.length; ++s) {
      const shape = shapes[s]!;
      const coords: Float64Array | undefined = shape.hullCoords;
      const t = shape.transform.position;
      const sr = shape.transform.rotation;
      if (coords !== undefined) {
        const cy: number = py + rm10 * t.x + rm11 * t.y + rm12 * t.z;
        const qx: number = rw * sr.x + rx * sr.w + ry * sr.z - rz * sr.y;
        const qy: number = rw * sr.y - rx * sr.z + ry * sr.w + rz * sr.x;
        const qz: number = rw * sr.z + rx * sr.y - ry * sr.x + rz * sr.w;
        const qw: number = rw * sr.w - rx * sr.x - ry * sr.y - rz * sr.z;
        const m10: number = 2 * (qx * qy + qw * qz);
        const m11: number = 1 - 2 * (qx * qx + qz * qz);
        const m12: number = 2 * (qy * qz - qw * qx);
        for (let k: number = 0; k < coords.length; k += 3) {
          const y: number = cy +
            m10 * coords[k]! +
            m11 * coords[k +
            1]! +
            m12 * coords[k +
            2]!;
          if (y < minY) minY = y;
        }
      } else {
        const centre = AutoMovieCoreVector3.add(
          bone.worldPosition,
          AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, t),
        );
        const y: number = shape.radius === undefined
          ? shape.bounds(centre, AutoMovieCoreQuaternion.multiply(bone.worldRotation, sr)).min.y
          : centre.y - shape.radius;
        if (y < minY) minY = y;
      }
    }
    return minY;
  }
  // As in ozz-animation 744eb9d99f LocalToModelJob::Run, restrict direct
  // assembly to the requested hierarchy. Digit goals can cross branches
  // and retain the complete fit. Held limb goals are applied after the pin.
  const readersByDemand: Map<string, ReturnType<typeof prepareDirectPostureBones>> =
    new Map();
  function framesFor(
    bones: Iterable<AutoMovieHumanoidBone>,
  ): ReturnType<typeof prepareDirectPostureBones> {
    const requested: AutoMovieHumanoidBone[] = [...bones].sort(
      (a, b): number => AutoMovieCoreBoneIndex[a] - AutoMovieCoreBoneIndex[b],
    );
    const signature: string = requested.join(",");
    const known: ReturnType<typeof prepareDirectPostureBones> | undefined =
      readersByDemand.get(signature);
    if (known !== undefined) return known;
    const direct: ReturnType<typeof prepareDirectPostureBones> =
      prepareDirectPostureBones(body, requested);
    function read(
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieResolvedBones {
      const cleared: IAutoMovieMotionHumanPosture = { ...posture, limbs: {} };
      return posture.digits === undefined
        ? direct(cleared)
        : floorShapes.posing(floorShapes.resolve(cleared).pose);
    }
    readersByDemand.set(signature, read);
    return read;
  }
  const allBonesReader: ReturnType<typeof framesFor> = framesFor(
    body.colliders.bones,
  );
  const lowSegsByPosture: Map<IAutoMovieMotionHumanPosture, readonly number[]> = new Map();
  function lowSegsOf(posture: IAutoMovieMotionHumanPosture): readonly number[] {
    let cached: readonly number[] | undefined = lowSegsByPosture.get(posture);
    if (cached !== undefined) return cached;
    const bones: IAutoMovieResolvedBones = allBonesReader(posture);
    const low: number[] = [];
    for (let i: number = 0; i < segBoneIndices.length; ++i)
      if (segmentMinY(i, bones, 0.3) < 0.3) low.push(i);
    cached = low;
    lowSegsByPosture.set(posture, cached);
    return cached;
  }
  const allSegments: readonly number[] = segBoneIndices.map(
    (_: number, index: number): number => index,
  );
  function intervalPin(
    aPosture: IAutoMovieMotionHumanPosture,
    bPosture: IAutoMovieMotionHumanPosture,
    target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
    material: boolean,
  ): ReturnType<typeof prepareSupportPinFloor> {
    let ordered: readonly number[] = allSegments;
    if (!material) {
      const set: Set<number> = new Set(lowSegsOf(aPosture));
      for (const idx of lowSegsOf(bPosture)) set.add(idx);
      if (set.size > 0 && set.size < segBoneIndices.length) ordered = [...set];
    }
    const demand: Set<AutoMovieHumanoidBone> = new Set([target.bone]);
    for (const index of ordered) demand.add(floorShapes.segments[index]!.bone);
    const read: ReturnType<typeof framesFor> = framesFor(demand);
    function minimum(bones: IAutoMovieResolvedBones): number {
      let minY: number = Infinity;
      for (let i: number = 0; i < ordered.length; ++i) {
        const y: number = segmentMinY(ordered[i]!, bones, minY);
        if (y < minY) minY = y;
      }
      return minY;
    }
    return prepareSupportPinFloor(target, read, minimum);
  }
  const pinFloorCache: Map<string, Map<IAutoMovieMotionHumanPosture, ISupportPinFloor>> = new Map();
  const project: IAutoMovieMotionHumanPosture.Projection = body.projection;
  let display: ReturnType<typeof prepareDisplayHumanPosture> | undefined;
  let lowest: ReturnType<typeof prepareLowestHumanColliders> | undefined;
  function heldFloor(posture: IAutoMovieMotionHumanPosture): number {
    display ??= prepareDisplayHumanPosture(body);
    lowest ??= prepareLowestHumanColliders(body);
    return posture.root.y - lowest(floorShapes.posing(display(posture)));
  }
  // Each held-legs reader's lowest points and seeds by posture, held by this
  // preparation for as long as it lives, as `pinFloorCache` is.
  const legLowest: Map<
    IPrepareSupportHeldLegsReader,
    Map<IAutoMovieMotionHumanPosture, number>
  > = new Map();
  const legSeeds: Map<
    IPrepareSupportHeldLegsReader,
    Map<
      IAutoMovieMotionHumanPosture,
      IAutoMovieMotionHumanResolveHumanPosture.INear
    >
  > = new Map();
  const preparedRepeats: Array<{
    a: IAutoMovieMotionHumanPosture;
    b: IAutoMovieMotionHumanPosture;
    signature: string;
    interval: ISupportInterval;
  }> = [];

  return (
    a: IKey,
    b: IKey,
    place: SupportContactPlace,
  ): IAutoMovieResult<ISupportInterval, IAutoMovieMotionError, null> => {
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
      return {
        success: true,
        value: { write: (): IAutoMovieMotionHumanPosture => held },
      };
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
            y: Math.max(shaped.root.y, floor(shaped, projection ?? project)),
          },
        };
      };
      const height = prepareSupportCurve(
        (w: number): readonly number[] => [
          exact(w, a.time + w * span, project).root.y,
        ],
        AutoMovieCoreFilmTolerance.REFINEMENT / 2,
        span,
      );
      if (!height.success) return height;
      const rootY = height.value;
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
      if (existing !== undefined)
        return { success: true, value: existing.interval };
    }

    const blend: (w: number) => IAutoMovieMotionHumanPosture =
      prepareSupportKeyBlended(body, a.posture, b.posture);
    const pinned: IPinned = preparePinned(
      body,
      {
        blend,
        floor,
        heldFloor: station === undefined ? undefined : heldFloor,
        lower,
        bind,
        framesOf,
        legsOf,
        pinFloor: intervalPin(
          a.posture,
          b.posture,
          form(pin)(aimed).target,
          hasMaterial,
        ),
        pinFloorCache,
        legLowest,
        legSeeds,
      },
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
    // The moving-material fallback uses the arm planner's own clock.
    const step: number = HUMAN_ARM_TRAJECTORY_STEP /
      Math.max(span, HUMAN_ARM_TRAJECTORY_STEP);

    // Prepare stationary root and lift residuals independently of the film rate.
    if (!pinned.material && pinned.sample !== undefined) {
      // A direct station path consumes the guide only at its control
      // points. Avoid fitting an intermediate curve just to resample it.
      if (station !== undefined) {
        const exact: ISupportInterval["write"] = (w, t) => {
          const p = pinned.placed(w, t, project);
          const rise: number = pinned.lift?.(w, p) ?? 0;
          return rise === 0
            ? p
            : { ...p, root: { ...p.root, y: p.root.y + rise } };
        };
        const result = station(a, b, common, place, exact);
        if (!result.success) return result;
        if (result.value !== exact)
          return { ...result, value: resting(a, b, result.value) };
      }
      const sampleAt = pinned.sample;
      const curveTolerance: number =
        station !== undefined
          ? AutoMovieCoreFilmTolerance.REFINEMENT / 2
          : AutoMovieCoreFilmTolerance.REFINEMENT;
      const rootFit = prepareSupportCurve(
        (w: number): readonly number[] => {
          const bounded = pinned.placed(w, a.time + w * span, project);
          return [bounded.root.x, bounded.root.y, bounded.root.z];
        },
        curveTolerance,
        span,
        pinned.endpoints?.[0],
        pinned.endpoints?.[1],
      );
      if (!rootFit.success) return rootFit;
      const rootCurve = rootFit.value;
      const lift = pinned.lift;
      const liftFit = lift === undefined
        ? undefined
        : prepareSupportCurve(
            (w: number): readonly number[] => {
              const root = rootCurve(w);
              return [
                lift(w, sampleAt(w, { x: root[0]!, y: root[1]!, z: root[2]! })),
              ];
            },
            curveTolerance,
            span,
            [0],
            [0],
          );
      if (liftFit !== undefined && !liftFit.success) return liftFit;
      const liftCurve = liftFit?.value;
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
        const bounded: IAutoMovieMotionHumanPosture = pinned.placed(
          w,
          t,
          projection!,
        );
        if (pinned.lift === undefined) return bounded;
        fallbackLifts ??= prepareSupportLiftTrajectory(step, pinned.lift);
        return {
          ...bounded,
          root: { ...bounded.root, y: bounded.root.y + fallbackLifts.read(w) },
        };
      };
      const interval: ISupportInterval = resting(a, b, write);
      if (repeatSignature !== undefined)
        preparedRepeats.push({ a: a.posture, b: b.posture, signature: repeatSignature, interval });
      return { success: true, value: interval };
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
      const bounded = pinned.placed(w, t, projection ?? project);
      if (lifts === undefined) return bounded;
      const y: number = bounded.root.y + lifts.read(ratioAt(w, t));
      return { ...bounded, root: { ...bounded.root, y } };
    };
    const observed: ReturnType<ReturnType<typeof prepareSupportStationInterval>> = station === undefined || a.posture === b.posture
      ? { success: true, value: write }
      : station(a, b, common, place, write);
    if (!observed.success) return observed;
    return {
      ...observed,
      value: pinned.material
        ? { write: observed.value }
        : resting(a, b, observed.value),
    };
  };
}
