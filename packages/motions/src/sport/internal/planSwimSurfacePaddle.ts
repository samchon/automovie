import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { prepareHumanTrunkRegion } from "../../compose/internal/solveHumanTrunkRegion";
import { ExerciseKey } from "../../exercise/internal/ExerciseKey";
import { prepareExerciseKeyBlend } from "../../exercise/internal/prepareExerciseKeyBlend";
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
  const makeKey: ReturnType<typeof ExerciseKey.prepareFrom> =
    ExerciseKey.prepareFrom(body);
  const reach: IAutoMovieMotionHumanExerciseKey.IKey = makeKey(
    { pitch: 67, neck: -37 },
    { ankle: -25, raise: 20 },
    { shoulder: 32, elbow: 76, hip: 12, knee: 29 },
    { shoulder: 91, elbow: 25, hip: -6, knee: 13 },
  );
  const pull: IAutoMovieMotionHumanExerciseKey.IKey = makeKey(
    { pitch: 67, neck: -37 },
    { ankle: -25, raise: 20 },
    { shoulder: 56, elbow: 83, hip: -5, knee: 14 },
    { shoulder: 52, elbow: 47, hip: 14, knee: 32 },
  );
  const phases: readonly IPhase[] = props.falter
    ? [
        { ratio: 0, key: reach, air: 0.03 },
        { ratio: 0.31, key: pull, air: 0.022 },
        {
          ratio: DIP,
          key: makeKey(
            { pitch: 52, roll: 13, neck: -20 },
            { ankle: -20, raise: 28 },
            { shoulder: 66, elbow: 86, hip: 26, knee: 49 },
            { shoulder: 21, elbow: 55, hip: 5, knee: 34 },
          ),
          air: -0.025,
        },
        { ratio: 0.8, key: ExerciseKey.mirror(reach), air: 0.025 },
        { ratio: 1, key: ExerciseKey.mirror(pull), air: 0.035 },
      ]
    : [
        { ratio: 0, key: reach, air: 0.025 },
        { ratio: 0.25, key: pull, air: 0.03 },
        { ratio: 0.5, key: ExerciseKey.mirror(reach), air: 0.025 },
        { ratio: 0.75, key: ExerciseKey.mirror(pull), air: 0.03 },
        { ratio: 1, key: reach, air: 0.025 },
      ];
  const spans: ISpan[] = phases
    .slice(1)
    .map((to: IPhase, index: number): ISpan => {
      const from: IPhase = phases[index]!;
      return {
        from,
        to,
        blend: prepareExerciseKeyBlend(from.key, to.key),
        progress: AutoMovieMotionHumanPhases.prepareProgress({
          from: from.ratio,
          to: to.ratio,
        }),
      };
    });
  const spanAt: (ratio: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      spans.length,
      (index: number): number => spans[index]!.to.ratio,
    );
  const period: number =
    planSwimSurfacePaddle.CYCLE[props.falter ? "falter" : "paddle"] * tempo;
  const duration: number = period * props.cycles;
  const trajectory: number =
    props.falter || props.stationary === true
      ? 0
      : props.cycles * TRAVEL_PER_CYCLE;
  const heading: number = (entry.yaw * Math.PI) / 180;
  const mouth: ReturnType<typeof prepareHumanTrunkRegion> =
    prepareHumanTrunkRegion({ body, region: "mouth" });
  const pin: ReturnType<typeof ExerciseKey.preparePinnedHeading> =
    ExerciseKey.preparePinnedHeading(body, HIPS, HIPS);
  function posture(
    t: number,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieMotionHumanPosture {
    const clamped: number = Math.max(0, Math.min(duration, t));
    const cycles: number = clamped / period;
    const cycle: number = props.falter ? cycles : cycles - Math.floor(cycles);
    const span: ISpan = spans[Math.min(spanAt(cycle), spans.length - 1)]!;
    const u: number = span.progress(cycle);
    const ratio: number = clamped / duration;
    const headed: number = turn * ratio;
    // The chord of a constant-curvature path lies along the midpoint heading.
    const half: number = (headed * Math.PI) / 360;
    const along: number = heading + half;
    const distance: number =
      trajectory * ratio * (half === 0 ? 1 : Math.sin(half) / half);
    const hip: IAutoMovieVector3 = {
      x: entry.root.x + Math.sin(along) * distance,
      y: water,
      z: entry.root.z + Math.cos(along) * distance,
    };
    const posed: IAutoMovieMotionHumanPosture = pin(
      span.blend(u),
      entry.yaw + headed,
      hip,
      projection,
    );
    const clearance: number = span.from.air + (span.to.air - span.from.air) * u;
    return {
      ...posed,
      root: {
        ...posed.root,
        y: posed.root.y + water + clearance - mouth(posed).point.y,
      },
    };
  }
  const events: IAutoMovieMotionEvent[] = props.falter
    ? [
        { name: "falter", ratio: 0.31 },
        { name: "dip", ratio: DIP },
        { name: "breath", ratio: 0.8 },
      ]
    : Array.from(
        { length: props.cycles },
        (_: unknown, i: number): IAutoMovieMotionEvent[] => [
          { name: "reachRight" + (i + 1), ratio: i / props.cycles },
          { name: "reachLeft" + (i + 1), ratio: (i + 0.5) / props.cycles },
          { name: "breath" + (i + 1), ratio: (i + 0.75) / props.cycles },
        ],
      ).flat();
  events.push({ name: "relax", ratio: 1 });
  const plan: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    contacts: [],
    events,
    posture,
  };
  HumanPreparedPlayback.attach(plan, body, {
    mode: "posture",
    phases: [
      {
        start: 0,
        end: duration,
        sample: (t, projection) => ({
          posture: posture(t, projection),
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
  stationary?: boolean;
}

interface IPhase {
  ratio: number;
  key: IAutoMovieMotionHumanExerciseKey.IKey;
  air: number;
}

interface ISpan {
  from: IPhase;
  to: IPhase;
  blend: ReturnType<typeof prepareExerciseKeyBlend>;
  progress: (ratio: number) => number;
}

// Provisional neutral-pace advance per dog-paddle cycle, metres.
const TRAVEL_PER_CYCLE: number = 0.6;
// The falter's dip, as a share of its single cycle.
const DIP: number = 0.58;
const HIPS: readonly AutoMovieHumanoidBone[] = [
  "leftUpperLeg",
  "rightUpperLeg",
];
