import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
  type AutoMovieCoreMotionKeyCurve,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitHumanLimbSpeed } from "../action-preparation/admitHumanLimbSpeed";
import type { prepareProjectHumanLimb } from "../arm-pose-planning/prepareProjectHumanLimb";
import type { IHumanKeyTrack } from "./IHumanKeyTrack";
import type { IHumanLimbKey } from "./IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "./IHumanLimbTrackKeys";
import { encodeHumanRadians } from "./encodeHumanRadians";
import { keyHumanLimbPoint } from "./keyHumanLimbPoint";
import type { IFittedHumanLimbKey } from "./prepare-fit-human-limb-key/IFittedHumanLimbKey";
import type { IFitted } from "./prepare-human-limb-track/IFitted";
import { prepareFitHumanLimbKey } from "./prepareFitHumanLimbKey";
import { prepareHumanCurveResult } from "./prepareHumanCurveResult";
import { prepareHumanTrackBase } from "./prepareHumanTrackBase";
import { refuseHumanPolynomial } from "./refuseHumanPolynomial";

/*
 * Each key fits from its own pose and goal (fitting.md, "Limbs"), or
 * reuses its verified fitted seed. The revolving seed uses the key's pole,
 * in radians about the root-to-end line (AutoMovieCoreHingedArmSwivel).
 * Playback follows the pole and twist convention of ozz-animation 744eb9d,
 * include/ozz/animation/runtime/ik_two_bone_job.h.
 */
/**
 * Prepare keyed wrist or ankle goals for closure in world or live-frame space.
 *
 * Store the key's place, rotation, swivel and twist. Keep the fitted wrist
 * for retained material contact, continue the shorter swivel arc through
 * extension when the fit admits it, and use
 * an authored position curve or arriving and leaving velocities when given.
 * Refuse a path above an authored pace.
 */
export function prepareHumanLimbTrackResult(
  props: IHumanLimbTrackKeys,
  opening?: (
    track: IHumanLimbTrackKeys,
    fit: ReturnType<typeof prepareFitHumanLimbKey>,
  ) => ReturnType<ReturnType<typeof prepareFitHumanLimbKey>>,
  projection?: typeof prepareProjectHumanLimb,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedLimb, IAutoMovieMotionError, null> {
  const fit: ReturnType<typeof prepareFitHumanLimbKey> =
    prepareFitHumanLimbKey(
      props,
      props.keys,
      props.keys.length > 1,
      projection,
    );
  const fittedKeys: IFittedHumanLimbKey[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  for (const [index, key] of props.keys.entries()) {
    const reading: ReturnType<typeof fit> = index === 0 && opening !== undefined
      ? opening(props, fit)
      : fit(key, index);
    warnings.push(...(reading.warnings ?? []));
    if (!reading.success)
      return { ...reading, ...(warnings.length === 0 ? {} : { warnings }) };
    fittedKeys.push(reading.value);
  }
  // The velocity check compares these two displayed keys, so a tangent
  // adjustment between them cannot recover a missed material point.
  if (props.shinTime !== undefined) {
    const center: number = props.keys.findIndex(
      (key: IHumanLimbKey): boolean => key.time === props.shinTime,
    );
    const shin: IFittedHumanLimbKey["shin"] = fittedKeys[center]?.shin;
    if (shin !== undefined) {
      for (const index of [center - 1, center + 1]) {
        const continued: ReturnType<NonNullable<IFittedHumanLimbKey["continueShin"]>> =
          fittedKeys[index]?.continueShin?.(shin);
        if (continued?.success) {
          warnings.push(...(continued.warnings ?? []));
          fittedKeys[index] = continued.value;
        }
      }
    }
  }
  for (let from: number = 0; from < fittedKeys.length;) {
    if (fittedKeys[from]!.continueSwivel === undefined) {
      ++from;
      continue;
    }
    let to: number = from + 1;
    while (fittedKeys[to]?.continueSwivel !== undefined) ++to;
    const before: IFittedHumanLimbKey | undefined = fittedKeys[from - 1];
    const after: IFittedHumanLimbKey | undefined = fittedKeys[to];
    const swivel: number | undefined = (before ?? after)?.swivel;
    if (swivel !== undefined) {
      const between: boolean = before !== undefined && after !== undefined;
      const start: number = between ? props.keys[from - 1]!.time : 0;
      const span: number = between ? props.keys[to]!.time - start : 0;
      const turn: number = between
        ? AutoMovieCoreMath.shortestDegrees(after!.swivel - swivel)
        : 0;
      if (!between || span > 0)
        for (let k: number = from; k < to; ++k) {
          const angle: number = between
            ? swivel + turn * ((props.keys[k]!.time - start) / span)
            : swivel;
          const continued: ReturnType<typeof fit> = fittedKeys[k]!.continueSwivel!(
            angle,
          );
          warnings.push(...(continued.warnings ?? []));
          if (!continued.success)
            return { ...continued, ...(warnings.length === 0 ? {} : { warnings }) };
          fittedKeys[k] = continued.value;
        }
    }
    from = to;
  }
  const fitted: readonly IFitted[] = props.keys.map(
    (key: IHumanLimbKey, index: number): IFitted => {
      const seed: IFittedHumanLimbKey = fittedKeys[index]!;
      const laid: IHumanLimbKey =
        seed.wrist === undefined
          ? key
          : {
              ...key,
              goal: {
                ...key.goal,
                point: seed.wrist.position,
                rotation: seed.wrist.rotation,
                ...(seed.knee === undefined ? {} : { bend: seed.knee }),
              },
            };
      return {
        key: laid,
        type: key.type === "stop" ? "stop" : "pass",
        time: key.time,
        rotation: laid.goal.rotation,
        swivel: seed.swivel,
        twist: seed.twist ?? 0,
        ...(seed.wristAngles === undefined ? {} : { wristAngles: seed.wristAngles }),
      };
    },
  );
  const placed: ReturnType<NonNullable<IHumanLimbTrackKeys["positionResult"]>> | undefined = props.positionResult?.(
    props.keys,
  );
  warnings.push(...(placed?.warnings ?? []));
  if (placed?.success === false)
    return { ...placed, ...(warnings.length === 0 ? {} : { warnings }) };
  function curve(
    channel: IHumanKeyTrack,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedCurve, IAutoMovieMotionError, null> {
    const read: ReturnType<typeof prepareHumanCurveResult> = prepareHumanCurveResult(
      channel,
    );
    if (read.warnings !== undefined) warnings.push(...read.warnings);
    if (!read.success) return { ...read, warnings };
    return read;
  }
  // A free turn about a material contact changes the joint's position.
  // The prescribed drive must join the same fitted frames as the rotation.
  let position: IAutoMovieMotionHumanPreparedCurve | undefined = placed?.value ??
    props.position?.(fittedKeys.some((seed: IFittedHumanLimbKey): boolean => seed.wrist !== undefined)
      ? fitted.map(({ key }: IFitted): IHumanLimbKey => key)
      : props.keys);
  if (position === undefined) {
    const path: ReturnType<typeof curve> = curve({
      type: "vector",
      keys: fitted.map((
        { key, rotation }: IFitted,
      ): ReturnType<typeof keyHumanLimbPoint> => {
        const point: ReturnType<typeof keyHumanLimbPoint> = keyHumanLimbPoint(key);
        if (props.pivot === undefined) return point;
        // Use the displayed key's turn, including any free roll around a bar.
        // Playback subtracts this same rotated offset at the requested time.
        return {
          ...point,
          value: AutoMovieCoreVector3.add(
            point.value,
            AutoMovieCoreQuaternion.rotateVector(rotation, props.pivot),
          ),
        };
      }),
    });
    if (!path.success) return path;
    position = path.value;
  }
  const rotation: ReturnType<typeof curve> = curve({
    type: "rotation",
    keys: fitted.map((
      { type, time, rotation }: IFitted,
    ): AutoMovieCoreMotionKeyCurve.IRotationKey =>
      ({ type, time, value: rotation })),
  });
  if (!rotation.success) return rotation;
  let wrist: IAutoMovieMotionHumanPreparedCurve | undefined;
  if (fitted.every(
    ({ wristAngles }: IFitted): boolean => wristAngles !== undefined,
  )) {
    const angles: ReturnType<typeof curve> = curve({
      type: "vector",
      keys: fitted.map((
        { type, time, wristAngles }: IFitted,
      ): AutoMovieCoreMotionKeyCurve.IVectorKey =>
        ({ type, time, value: wristAngles! })),
    });
    if (!angles.success) return angles;
    wrist = angles.value;
  }
  const swivel: ReturnType<typeof curve> = curve({
    type: "scalar",
    angle: true,
    keys: fitted.map((
      { type, time, swivel }: IFitted,
    ): AutoMovieCoreMotionKeyCurve.IKey =>
      ({ type, time, value: swivel })),
  });
  if (!swivel.success) return swivel;
  const twist: ReturnType<typeof curve> = curve({
    type: "scalar",
    keys: fitted.map((
      { type, time, twist }: IFitted,
    ): AutoMovieCoreMotionKeyCurve.IKey =>
      ({ type, time, value: twist })),
  });
  if (!twist.success) return twist;
  const pole: IAutoMovieMotionHumanPreparedCurve | null = encodeHumanRadians(
    swivel.value,
  );
  if (pole === null)
    return { ...refuseHumanPolynomial(fitted.length), warnings };
  const axial: IAutoMovieMotionHumanPreparedCurve | null = encodeHumanRadians(
    twist.value,
  );
  if (axial === null)
    return { ...refuseHumanPolynomial(fitted.length), warnings };
  const track: IAutoMovieMotionHumanPreparedLimb = {
    type: "limb",
    ...prepareHumanTrackBase(props),
    limb: props.limb,
    ...(props.pivot === undefined ? {} : { pivot: props.pivot }),
    ...(props.input === undefined ? {} : { input: props.input }),
    position,
    rotation: rotation.value,
    ...(wrist === undefined ? {} : { wrist }),
    swivel: pole,
    twist: axial,
  };
  if (props.pace !== undefined) {
    const admitted: ReturnType<typeof admitHumanLimbSpeed> = admitHumanLimbSpeed(
      track,
      props.pace,
    );
    warnings.push(...(admitted.warnings ?? []));
    if (!admitted.success)
      return { ...admitted, ...(warnings.length === 0 ? {} : { warnings }) };
  }
  return {
    success: true,
    value: track,
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}
