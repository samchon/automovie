import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionHumanRepeatJoint,
} from "@automovie/interface";
import { humanStrokeClock } from "../../compose/internal/humanStrokeClock";
import { humanStrokeDecisive } from "../../compose/internal/humanStrokeDecisive";
import { humanStrokeStops } from "../../compose/internal/humanStrokeStops";
import type { IHumanStrokeClock } from "../../compose/internal/IHumanStrokeClock";
import { prepareHumanJointTrack } from "../../compose/prepared/prepareHumanJointTrack";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";

/** Prepare a repeated swing or orbit as additive joint tracks. */
export function prepareHumanRepeatedJoints<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanRepeat.IOf<Instant>,
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedPart {
  const stroke: IAutoMovieMotionHumanRepeatJoint =
    props.stroke as IAutoMovieMotionHumanRepeatJoint;
  const clock: IHumanStrokeClock = humanStrokeClock(context, {
    count: props.count,
    start,
    end,
    ...(props.envelope === undefined ? {} : { envelope: props.envelope }),
  });
  const orbit: IAutoMovieMotionHumanJoints.Angles | undefined = stroke.orbit;
  const weights: readonly (readonly [number, number])[] =
    orbit === undefined ? JOINT_SWING_WEIGHTS : JOINT_ORBIT_WEIGHTS;
  const times: number[] = humanStrokeStops(
    clock,
    orbit === undefined ? undefined : JOINT_ORBIT_RATIOS,
  );
  const keys: IJointStrokeKey[] = times.map(
    (time: number, k: number): IJointStrokeKey => {
      const phase: number = k % weights.length;
      const [primary, secondary] = weights[phase]!;
      const amplitude: number =
        phase === 0 ? 0 : clock.amplitudes[Math.floor(k / weights.length)]!;
      return {
        type: phase === 0 || orbit === undefined ? "stop" : "pass",
        time,
        primary: primary * amplitude,
        secondary: secondary * amplitude,
      };
    },
  );
  const bones: AutoMovieHumanoidBone[] = Object.keys(
    orbit === undefined ? stroke.angles : { ...stroke.angles, ...orbit },
  ) as AutoMovieHumanoidBone[];
  return prepareHumanPart({
    tracks: bones.map(
      (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint => {
        const angles: readonly [number, number, number] =
          stroke.angles[bone] ?? ZERO_JOINT_ANGLES;
        const shifted: readonly [number, number, number] =
          orbit?.[bone] ?? ZERO_JOINT_ANGLES;
        return prepareHumanJointTrack({
          start,
          end,
          bone,
          blend: "add",
          angles: keys.map(
            ({
              type,
              time,
              primary,
              secondary,
            }: IJointStrokeKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
              type,
              time,
              value: {
                x: angles[0] * primary + shifted[0] * secondary,
                y: angles[1] * primary + shifted[1] * secondary,
                z: angles[2] * primary + shifted[2] * secondary,
              },
            }),
          ),
        });
      },
    ),
    events:
      props.events === undefined
        ? []
        : humanStrokeDecisive(stroke, clock).map(
            (time: number, n: number): IAutoMovieMotionEvent => ({
              name: `${props.events}${n + 1}`,
              time,
            }),
          ),
    variations: clock.variations,
  });
}

/** A cycle key's time and the scaled weights on the two angle sets. */
interface IJointStrokeKey {
  type: "stop" | "pass";
  time: number;
  primary: number;
  secondary: number;
}

const ZERO_JOINT_ANGLES: readonly [number, number, number] = [0, 0, 0];
const JOINT_SWING_WEIGHTS: readonly (readonly [number, number])[] = [
  [0, 0],
  [1, 0],
];

/**
 * The cosine and sine weights used by `selfAction`'s roll, with the first
 * peak at midcycle. Ease from and to zero over the outer quarters, with half
 * radius at each ramp's midpoint. The curve passes through the interior keys.
 */
const JOINT_ORBIT_WEIGHTS: readonly (readonly [number, number])[] = [
  [0, 0],
  [-Math.SQRT1_2 / 2, -Math.SQRT1_2 / 2],
  [0, -1],
  [Math.SQRT1_2, -Math.SQRT1_2],
  [1, 0],
  [Math.SQRT1_2, Math.SQRT1_2],
  [0, 1],
  [-Math.SQRT1_2 / 2, Math.SQRT1_2 / 2],
];

const JOINT_ORBIT_RATIOS: readonly number[] = JOINT_ORBIT_WEIGHTS.slice(1).map(
  (_weight: readonly [number, number], i: number): number =>
    (i + 1) / JOINT_ORBIT_WEIGHTS.length,
);
