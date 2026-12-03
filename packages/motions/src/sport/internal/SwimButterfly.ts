import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSwimStroke,
} from "@automovie/interface";

import type { ExerciseKey } from "../../exercise/internal/ExerciseKey";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Chollet et al. (2006), Tables 1 to 3, V50 means. The leg cuts are the arm cuts
 * plus T1 through T4. Table 3 fixes their relation to hand entry on the same clock.
 * https://doi.org/10.1055/s-2005-865658
 */
const PERIOD: number = 60 / 53.3;

/** The V50 mean travel speed in metres per second from Table 1. */
export const BUTTERFLY_V50_SPEED: number = 1.73;

/*
 * One bilateral cycle under World Aquatics, Part Two, 8.2 and 8.3 (June 2025).
 * https://resources.fina.org/fina/document/2025/07/01/ed3110a4-2291-411d-8526-6f641bd9237a/Competition-Regulations_June-2025_Clean-updated-01.07.2025-.pdf#page=76
 *
 * Geometry is retimed from the corresponding Swumsuit butterfly samples.
 * The source is Nakashima's video-fitted motion, with no source body lengths.
 * https://www.swum.org/ISABMEC2006_Motomu_Nakashima.pdf
 * https://www.swum.org/swumsuit/butterfly3.zip (2026-11-24)
 * SHA-256 319e721dd9b547330dd735c76f82097ccd96f9b1cb105a4b67029db7698a5256
 *
 * In butterfly/joint_motion.dat, zero-based frames are 15, 16, 2, 4, 7, 8,
 * 11, 12 and 14. A source vector (x, y, z) becomes (y, z, x).
 * Upper-arm and forearm directions are expressed in the source chest frame.
 * Shoulder elevation is their swing in the canonical arm chart. The angle
 * between the directions gives elbow flexion and their plane gives arm twist.
 * Use zero axial twist at a straight elbow, where that plane is undefined.
 * The sagittal torso, neck and leg values come from the relative rotations.
 * Frame 14 is two thirds of the source arc from frame 12 to frame 15.
 */
const KEYS: readonly IButterflyKey[] = [
  {
    time: 0,
    cue: "armEntry",
    trunk: [90, -0.5, -4, 2.3],
    arm: [-2.6, 159.2, 0, 0],
    leg: [0, 38, -60],
  },
  {
    time: 0.01 * PERIOD,
    cue: "kickDown1_",
    trunk: [90, 0, 10, -5],
    arm: [-6.1, 176.1, 0, 0],
    leg: [10, 67.6, -85],
  },
  {
    time: 0.182 * PERIOD,
    cue: "kickUp1_",
    trunk: [90, 0, -27, -10.5],
    arm: [-3.1, 161.4, 33.7, 7],
    leg: [35, 0, -70],
  },
  {
    time: 0.263 * PERIOD,
    cue: "armPull",
    trunk: [90, -1, -30, -11.2],
    arm: [3.7, 128.5, 36.6, 50],
    leg: [5, 0, -68],
  },
  {
    time: 0.478 * PERIOD,
    cue: "kickDown2_",
    trunk: [90, -4.5, -19.5, -12.5],
    arm: [40.3, 59.4, 2.5, 85],
    leg: [3, 44, -89],
  },
  {
    time: 0.507 * PERIOD,
    cue: "armPush",
    trunk: [90, -8, -20, -12.7],
    arm: [21.8, 23.5, -18.1, 75],
    leg: [13, 57, -90],
  },
  {
    time: 0.704 * PERIOD,
    cue: "kickUp2_",
    trunk: [75, -5, -13, -11.5],
    arm: [-21, 7.2, -8.7, 5],
    leg: [3.25, 0, -88],
  },
  {
    time: 0.728 * PERIOD,
    cue: "armRecovery",
    trunk: [82, -5, -12, -9.5],
    arm: [-32.2, 35.6, 0, 0],
    leg: [0, 0, -84],
  },
  {
    time: PERIOD * (0.728 + (1 - 0.728) * (2 / 3)),
    trunk: [90, -2, -11, 1.5],
    arm: [-27.7, 89, 0, 0],
    leg: [-3, 15, -30],
  },
];

interface IButterflyKey {
  readonly time: number;
  readonly cue?: string;
  readonly trunk: readonly [
    pitch: number,
    spine: number,
    chest: number,
    neck: number,
  ];
  readonly arm: readonly [
    shoulder: number,
    raise: number,
    twist: number,
    elbow: number,
  ];
  readonly leg: readonly [hip: number, knee: number, ankle: number];
}

/** Admit the measured cadence before preparing a body. */
export function butterflyPeriod(tempo: number): number {
  AutoMovieMotionHumanRefusal.Bound.within("tempo", tempo, 1, 1);
  return PERIOD;
}

/** The named arm and kick phase starts, in seconds inside one cycle. */
export const BUTTERFLY_CUES: readonly IButterflyCue[] = KEYS.flatMap(
  ({ cue, time }) => (cue === undefined ? [] : [{ name: cue, time }]),
);

interface IButterflyCue {
  readonly name: string;
  readonly time: number;
}

/** Retarget the fixed bilateral keys to the supplied body. */
export function butterflyStroke(
  body: IAutoMovieMotionHumanBody,
  key: ReturnType<typeof ExerciseKey.prepareFrom>,
): IAutoMovieMotionHumanSwimStroke.IStroke {
  return {
    supine: false,
    speed: BUTTERFLY_V50_SPEED,
    keys: KEYS.map(({ time, trunk, arm, leg }, index) => {
      const [pitch, spine, chest, neck] = trunk;
      const [shoulder, raise, twist, elbow] = arm;
      const [hip, knee, ankle] = leg;
      const left: IAutoMovieJointPose = body.projection.values(
        "leftFoot",
        ankle,
        null,
        null,
      );
      const right: IAutoMovieJointPose = body.projection.values(
        "rightFoot",
        ankle,
        null,
        null,
      );
      return [
        key(
          { pitch, spine: [spine, 0, 0], chest: [chest, 0, 0], neck },
          { shoulder, raise, twist, elbow, hip, knee },
          { ankle: left.flexion ?? 0 },
          { ankle: right.flexion ?? 0 },
        ),
        index === 0
          ? PERIOD - KEYS[KEYS.length - 1]!.time
          : time - KEYS[index - 1]!.time,
      ];
    }),
  };
}
