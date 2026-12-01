import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { prepareHumanTrunkReading } from "../../compose/internal/prepareHumanTrunkReading";
import { readHumanTrunkRegion } from "../../compose/internal/readHumanTrunkRegion";
import { ExerciseKey } from "../../exercise/internal/ExerciseKey";
import { HumanPreparedPlayback } from "../../perform/internal/HumanPreparedPlayback";

/*
 * Front paddle travels on the surface with short alternating submerged
 * reaches and pulls, and alternating kicks from the hip. The Swimming
 * Teachers' Association describes front paddle and vertical treading
 * separately (School Swimming Manual, Beginner, lessons 2 and 3,
 * https://www.sta.co.uk/wp-content/uploads/2017/05/STA-School-Swimming-Manual.pdf).
 * The trim, cadence, travel and clearance model a short film passage and
 * have no measured speed calibration. Falter is one authored loss of rhythm,
 * followed by a chance to breathe and continue in another surface action.
 */
export function planSwimSurfacePaddle(
  props: IProps,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, water, tempo, turn } = props;
  const reach: IAutoMovieMotionHumanExerciseKey.IKey = ExerciseKey.from(
    body,
    { pitch: 67, neck: -37 },
    { ankle: -25, raise: 20 },
    { shoulder: 32, elbow: 76, hip: 12, knee: 29 },
    { shoulder: 91, elbow: 25, hip: -6, knee: 13 },
  );
  const pull: IAutoMovieMotionHumanExerciseKey.IKey = ExerciseKey.from(
    body,
    { pitch: 67, neck: -37 },
    { ankle: -25, raise: 20 },
    { shoulder: 56, elbow: 83, hip: -5, knee: 14 },
    { shoulder: 52, elbow: 47, hip: 14, knee: 32 },
  );
  const phases: readonly IPhase[] = props.falter
    ? [
        { share: 0, key: reach, air: 0.03 },
        { share: 0.31, key: pull, air: 0.022 },
        {
          share: DIP,
          key: ExerciseKey.from(
            body,
            { pitch: 52, roll: 13, neck: -20 },
            { ankle: -20, raise: 28 },
            { shoulder: 66, elbow: 86, hip: 26, knee: 49 },
            { shoulder: 21, elbow: 55, hip: 5, knee: 34 },
          ),
          air: -0.025,
        },
        { share: 0.8, key: ExerciseKey.mirror(reach), air: 0.025 },
        { share: 1, key: ExerciseKey.mirror(pull), air: 0.035 },
      ]
    : [
        { share: 0, key: reach, air: 0.025 },
        { share: 0.25, key: pull, air: 0.03 },
        { share: 0.5, key: ExerciseKey.mirror(reach), air: 0.025 },
        { share: 0.75, key: ExerciseKey.mirror(pull), air: 0.03 },
        { share: 1, key: reach, air: 0.025 },
      ];
  const spans: ISpan[] = phases
    .slice(1)
    .map((to: IPhase, index: number): ISpan => {
      const from: IPhase = phases[index]!;
      return { from, to, blend: ExerciseKey.prepareBlend(from.key, to.key) };
    });
  const last: ISpan = spans[spans.length - 1]!;
  const period: number =
    planSwimSurfacePaddle.CYCLE[props.falter ? "falter" : "paddle"] * tempo;
  const duration: number = period * props.cycles;
  const trajectory: number = props.falter ? 0 : props.cycles * TRAVEL_PER_CYCLE;
  const mouth: ((
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IAutoMoviePoseResolution.ISource,
  ) => IAutoMovieVector3) =
    (
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieVector3 =>
  readHumanTrunkRegion(
    prepareHumanTrunkReading({ body, posture, regions: ["mouth"], casts: false }),
    "mouth",
  ).point;
  function posture(
    seconds: number,
    _channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
    resolution?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
    projection?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[3],
    _evaluation?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[4],
  ): IAutoMovieMotionHumanPosture {
    const t: number = Math.max(0, Math.min(duration, seconds));
    const elapsed: number = t / period;
    const phase: number = props.falter
      ? elapsed
      : elapsed - Math.floor(elapsed);
    const span: ISpan =
      spans.find((candidate: ISpan): boolean => phase <= candidate.to.share) ??
      last;
    const blend: number = AutoMovieMotionHumanPhases.progress({
      value: phase,
      from: span.from.share,
      to: span.to.share,
    });
    const progress: number = t / duration;
    const headed: number = turn * progress;
    // The chord of a constant-curvature path lies along the midpoint heading.
    const half: number = (headed * Math.PI) / 360;
    const along: number = (entry.yaw * Math.PI) / 180 + half;
    const distance: number =
      trajectory * progress * (half === 0 ? 1 : Math.sin(half) / half);
    const hip: IAutoMovieVector3 = {
      x: entry.root.x + Math.sin(along) * distance,
      y: water,
      z: entry.root.z + Math.cos(along) * distance,
    };
    const posed: IAutoMovieMotionHumanPosture = ExerciseKey.pinned(
      body,
      span.blend(blend),
      entry.yaw + headed,
      HIPS,
      hip,
      HIP_BONES,
      resolution,
      projection,
    );
    const clearance: number =
      span.from.air + (span.to.air - span.from.air) * blend;
    return {
      ...posed,
      root: {
        ...posed.root,
        y: posed.root.y + water + clearance - mouth(posed, resolution).y,
      },
    };
  }
  const events: IAutoMovieMotionEvent[] = props.falter
    ? [
        { name: "falter", share: 0.31 },
        { name: "dip", share: DIP },
        { name: "breath", share: 0.8 },
      ]
    : Array.from(
        { length: props.cycles },
        (_: unknown, i: number): IAutoMovieMotionEvent[] => [
          { name: "reachRight" + (i + 1), share: i / props.cycles },
          { name: "reachLeft" + (i + 1), share: (i + 0.5) / props.cycles },
          { name: "breath" + (i + 1), share: (i + 0.75) / props.cycles },
        ],
      ).flat();
  events.push({ name: "relax", share: 1 });
  const plan: IAutoMovieMotionHumanActionPlan = {
    duration,
    contacts: [],
    events,
    posture,
  };
  HumanPreparedPlayback.attach(plan, body, {
    mode: "posture",
    phases: [
      {
        from: 0,
        to: duration,
        sample: (
          ...args: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>
        ): IPlanSwimSurfacePaddleSampleResult => ({
          posture: posture(...args),
        }),
      },
    ],
  });
  return plan;
}

/*
 * The surface paddle's cycles.
 */
export namespace planSwimSurfacePaddle {
  /*
   * One cycle's seconds at the natural tempo: a dog paddle's and a falter's
   * single cycle (provisional; the cadence models a short film passage with
   * no measured calibration, as the law states).
   */
  export const CYCLE: Readonly<Record<"paddle" | "falter", number>> = {
    paddle: 1.1,
    falter: 1.65,
  };
}

interface IProps {
  body: IAutoMovieMotionHumanBody;
  entry: IAutoMovieMotionHumanPosture;
  water: number;
  tempo: number;
  cycles: number;
  turn: number;
  falter: boolean;
}

interface IPhase {
  share: number;
  key: IAutoMovieMotionHumanExerciseKey.IKey;
  air: number;
}

interface ISpan {
  from: IPhase;
  to: IPhase;
  blend: ReturnType<typeof ExerciseKey.prepareBlend>;
}

// Provisional neutral-pace advance per dog-paddle cycle, metres.
const TRAVEL_PER_CYCLE: number = 0.6;
// The falter's dip, as a share of its single cycle.
const DIP: number = 0.58;
const HIPS: readonly AutoMovieHumanoidBone[] = [
  "leftUpperLeg",
  "rightUpperLeg",
];
const HIP_BONES: ReadonlySet<AutoMovieHumanoidBone> = new Set(HIPS);

interface IPlanSwimSurfacePaddleSampleResult {
  posture: IAutoMovieMotionHumanPosture;
}
