import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartReachBoth,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionHumanTimedOperation,
  IAutoMovieMotionHumanTool,
  IAutoMovieMotionHumanTraceCircle,
} from "@automovie/interface";

type Phase = "approach" | "ready" | "recover";
type LongPhase = Phase | `${AutoMovieMotionHumanTool.IKey["name"]}${number}`;

/** Repeated work with a tool the performer holds by its grip. */
export namespace AutoMovieMotionHumanTool {
  /** Give the work its actual orientation. Stirring also needs the vessel rim. */
  export type ICycles = Omit<IAutoMovieMotionHumanTool.ICycles, "count" | "tool" | "on"> & {
    count: number;
  } & (
    | { tool: "hammer" | "saw" | "screwdriver"; on: IAutoMovieMotionFrameTarget }
    | { tool: "stir"; on: IAutoMovieMotionFrameTargetSite & { entity: string } }
  );

  /** A shared stroke drives the work phase and its numbered contacts. */
  export function cycles(
    props: ICycles,
  ): IAutoMovieMotionHumanTimedOperation<Phase, IAutoMovieMotionHumanPartReachArm<Phase | "end">> {
    const { goal, ...cycles } = describeStroke(props);
    const { stroke, count } = cycles;
    const face: IAutoMovieMotionFrameTarget = { type: "site", entity: props.prop, site: "face" };
    return {
      clock: {
        phases: [
          {
            name: "approach",
            length: {
              type: "aimed",
              reach: { type: "frames", from: face, to: goal.target },
              target: 0,
            },
            event: false,
          },
          {
            name: "ready",
            length: {
              type: "operation",
              operation: {
                type: "of",
                props: {
                  ...cycles,
                  effector: goal.effector,
                  start: "start",
                  end: "end",
                },
              },
            },
          },
          {
            name: "recover",
            length: {
              type: "transport",
              reach: { type: "frames", from: face, to: goal.target },
            },
          },
        ],
        ...(props.manner === undefined ? {} : { manner: props.manner }),
      },
      operation: {
        type: "reachArm",
        props: {
          side: props.side,
          stages: [
            { type: "goal", goal, start: "ready" },
            {
              type: "stroke",
              stroke,
              effector: goal.effector,
              count,
              start: "ready",
              end: "recover",
              events: "contact",
            },
          ],
          back: "end",
        },
      },
    };
  }

  /** A pose a long tool passes in each stroke. */
  export interface IKey {
    /** What happens there. */
    name:
      | "raised"
      | "contact"
      | "drive"
      | "lever"
      | "lift"
      | "throw"
      | "pull"
      | "carry";

    /** Seconds from this key to the next. */
    seconds: number;

    /** The end of the tool that is placed: its working face or its grip. */
    site: "face" | "grip";

    /** Where it is placed, the line from the grip to the face along +Z. */
    target: IAutoMovieMotionFrameTarget;

    /** Whether the tool's line is left to the arms. */
    free?: true;

    /** The leading hand's share of the way from the grip to the face. */
    slide: number;
  }

  /** Each stroke can have a different reach, work point and sliding grip. */
  export interface ITwoHanded {
    side: AutoMovieHumanSide;
    prop: string;
    approach: number;
    relax: number;
    strokes: readonly [readonly [IKey, ...IKey[]], ...(readonly [IKey, ...IKey[]])[]];
  }

  /** Coordinate the tool face and the guiding hand on one stroke clock. */
  export function twoHanded(
    props: ITwoHanded,
  ): IAutoMovieMotionHumanTimedOperation<LongPhase, IAutoMovieMotionHumanPartReachBoth<LongPhase | "end">> {
    const { side, prop, relax } = props;
    const lead: AutoMovieHumanSide = side === "left" ? "right" : "left";
    const phases: IAutoMovieMotionHumanPhases.IPhase<LongPhase>[] = [
      { name: "approach", length: props.approach, event: false },
    ];
    const trailing: IAutoMovieMotionHumanReach.IStage<LongPhase>[] = [];
    const leading: IAutoMovieMotionHumanReach.IStage<LongPhase>[] = [];
    for (const [round, keys] of props.strokes.entries())
      for (const [index, key] of keys.entries()) {
        const start: LongPhase =
          round === 0 && index === 0 ? "ready" : `${key.name}${round + 1}`;
        phases.push({ name: start, length: key.seconds });
        trailing.push({
          type: "goal",
          start,
          goal: {
            effector: {
              type: "held",
              prop,
              site: key.site,
              ...(key.free ? {} : { axis: { from: "grip", to: "face" } }),
            },
            target: key.target,
          },
        });
        leading.push({
          type: "goal",
          start,
          goal: {
            effector: { type: "hand", side: lead, surface: "grip" },
            target: {
              type: "between",
              a: { type: "site", entity: prop, site: "grip" },
              b: { type: "site", entity: prop, site: "face" },
              share: key.slide,
            },
            align: "contact",
          },
        });
      }
    phases.push({ name: "recover", length: relax });
    function arm(
      which: AutoMovieHumanSide,
    ): Omit<IAutoMovieMotionHumanReach.IArm<LongPhase | "end">, "phases"> {
      return {
        side: which,
        stages: which === side ? trailing : leading,
        shape: "fist",
        recourse: ["lower", "lean"],
        ...(relax === 0 ? {} : { back: "end" }),
      };
    }
    return {
      clock: { phases },
      operation: {
        type: "reachBoth",
        props: { left: arm("left"), right: arm("right") },
      },
    };
  }
}

interface IHumanToolStroke {
  /** The contact the cycles start from. */
  goal: IAutoMovieMotionHumanEffectorGoal;

  /** One cycle. */
  stroke: IAutoMovieMotionHumanRepeat.IStroke;

  /** How many cycles. */
  count: number;

  /** Seconds of one cycle; the default repeat pace when absent. */
  cycleSeconds?: number;
}

/**
 * State where a tool's face meets its work, the cycle it repeats there and how
 * long one cycle lasts.
 *
 * @see Leventhal et al. 2010, J Hand Surg Am 35:1097: a hammer's 70 degree windup
 * @see Petrič et al. 2017, Front Comput Neurosci 11:45: hammering at 2 Hz
 * @see Starke and Baber 2017, PLOS ONE 12:e0173281, experiment 5: sawing at 2 Hz
 *   with strokes of half the forearm
 * @see Bano, Mallick and Khan 2013, Int J Ergonomics 4:1: a comfortable 60 degree
 *   turn, 30 each way
 */
function describeStroke({
  tool,
  prop,
  on,
  count,
}: AutoMovieMotionHumanTool.ICycles): IHumanToolStroke {
  const effector: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop,
    site: "face",
  };
  const work: IAutoMovieMotionFrameTarget = on;
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector,
    target: work,
    align: "contact",
  };
  switch (tool) {
    case "hammer":
      return {
        goal,
        stroke: { type: "pivot", goal: work, about: "wrist", angle: 70 },
        count,
        cycleSeconds: 0.5,
      };
    case "saw": {
      return {
        goal,
        stroke: {
          type: "between",
          from: { ...goal, target: alongSaw(work, -0.25) },
          to: { ...goal, target: alongSaw(work, 0.25) },
        },
        count,
        cycleSeconds: 0.5,
      };
    }
    case "screwdriver":
      return {
        goal,
        stroke: { type: "twist", effector, angle: 30 },
        count,
      };
    case "stir": {
      const spoon: IAutoMovieMotionHumanEffectorHeld = {
        ...effector,
        axis: { from: "grip", to: "face" },
      };
      const rim: IAutoMovieMotionFrameTargetSite = {
        type: "site",
        entity: on.entity,
        site: "rim",
      };
      const bowl: IAutoMovieMotionFrameTarget = {
        type: "between",
        a: on,
        b: rim,
        axes: "world",
      };
      const circle: IAutoMovieMotionHumanTraceCircle = {
        type: "circle",
        radius: { site: rim, measure: "radius" },
      };
      return {
        goal: {
          effector: spoon,
          target: { type: "proportional", of: bowl, pitch: 90 },
          align: "frame",
        },
        stroke: { type: "trace", effector: spoon, path: circle, frame: bowl },
        count,
      };
    }
  }
}

/** A point of the cut a share of the forearm along the blade. */
function alongSaw(
  of: IAutoMovieMotionFrameTarget,
  forearm: number,
): IAutoMovieMotionFrameTarget {
  return { type: "proportional", of, z: { shares: { forearm } } };
}
