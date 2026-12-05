import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbKey } from "./IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "./IHumanLimbTrackKeys";
import { admitHumanLimbSpeed } from "../action-preparation/admitHumanLimbSpeed";
import { keyHumanLimbPoint } from "./keyHumanLimbPoint";
import { prepareFitHumanLimbKey } from "./prepareFitHumanLimbKey";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanTrackBase } from "./prepareHumanTrackBase";
import { radiansHumanCurve } from "./radiansHumanCurve";

/*
 * Each key fits from its own pose and goal (fitting.md, "Limbs"), or
 * reuses its verified fitted seed. The revolving seed uses the key's pole,
 * in radians about the root-to-end line (AutoMovieEngineHingedArmSwivel).
 * Playback follows the pole and twist convention of ozz-animation 744eb9d,
 * include/ozz/animation/runtime/ik_two_bone_job.h.
 */
/**
 * Prepare keyed wrist or ankle goals for closure in world or live-frame space.
 *
 * Store the key's place, rotation, swivel and twist. Keep the fitted wrist
 * for retained material contact, unwrap swivel by the shorter arc, and use
 * an authored position curve or arriving and leaving velocities when given.
 * Refuse a path above an authored pace.
 */
export function prepareHumanLimbTrack(
  props: IHumanLimbTrackKeys,
): IAutoMovieMotionHumanPreparedLimb {
  const fit: ReturnType<typeof prepareFitHumanLimbKey> =
    prepareFitHumanLimbKey(props);
  const fitted: readonly IFitted[] = props.keys.map(
    (key: IHumanLimbKey, index: number): IFitted => {
      const seed: ReturnType<typeof fit> = fit(key, index);
      const laid: IHumanLimbKey =
        seed.wrist === undefined
          ? key
          : {
              ...key,
              goal: {
                ...key.goal,
                point: seed.wrist.position,
                rotation: seed.wrist.rotation,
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
  const track: IAutoMovieMotionHumanPreparedLimb = {
    type: "limb",
    ...prepareHumanTrackBase(props),
    limb: props.limb,
    ...(props.input === undefined ? {} : { input: props.input }),
    position:
      props.position?.(props.keys) ??
      prepareHumanCurve({
        type: "vector",
        keys: fitted.map(({ key }: IFitted) => keyHumanLimbPoint(key)),
      }),
    rotation: prepareHumanCurve({
      type: "rotation",
      keys: fitted.map(
        ({
          type,
          time,
          rotation,
        }: IFitted): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
          type,
          time,
          value: rotation,
        }),
      ),
    }),
    ...(fitted.every(({ wristAngles }: IFitted): boolean => wristAngles !== undefined)
      ? {
          wrist: prepareHumanCurve({
            type: "vector",
            keys: fitted.map(({ type, time, wristAngles }: IFitted): AutoMovieEngineMotionKeyCurve.IVectorKey =>
              ({ type, time, value: wristAngles! }),
            ),
          }),
        }
      : {}),
    swivel: radiansHumanCurve(
      prepareHumanCurve({
        type: "scalar",
        angle: true,
        keys: fitted.map(
          ({
            type,
            time,
            swivel,
          }: IFitted): AutoMovieEngineMotionKeyCurve.IKey => ({
            type,
            time,
            value: swivel,
          }),
        ),
      }),
    ),
    twist: radiansHumanCurve(
      prepareHumanCurve({
        type: "scalar",
        keys: fitted.map(
          ({
            type,
            time,
            twist,
          }: IFitted): AutoMovieEngineMotionKeyCurve.IKey => ({
            type,
            time,
            value: twist,
          }),
        ),
      }),
    ),
  };
  if (props.pace !== undefined) admitHumanLimbSpeed(track, props.pace);
  return track;
}

/**
 * A key as the rotation, the swivel and the twist pass through it.
 */
interface IFitted {
  /** The position key, with its fitted wrist when it holds a material point. */
  key: IHumanLimbKey;

  /** Whether they rest there or pass through. */
  type: "stop" | "pass";

  /** Action seconds. */
  time: number;

  /** The hand's or foot's rotation. */
  rotation: IHumanLimbKey["goal"]["rotation"];

  /** The fit's swivel, degrees. */
  swivel: number;

  /** The fit's twist, degrees. */
  twist: number;

  /** Fitted clinical wrist angles, degrees. */
  wristAngles?: IAutoMovieVector3;
}
