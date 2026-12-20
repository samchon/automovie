import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartReachBoth,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesPaced,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionHumanTimedOperation,
  IAutoMovieMotionHumanTool,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

type Phase = "approach" | "ready" | "recover";
type LongPhase = Phase | `${AutoMovieMotionHumanTool.IKey["name"]}${number}`;

/** Repeated work with a tool the performer holds by its grip. */
export namespace AutoMovieMotionHumanTool {
  /** Explicit seconds or a steady pace over the compiler-measured tool travel. */
  export type ReachTiming = number | IAutoMovieMotionHumanPhasesPaced.IPace;

  /** State a cycle period in seconds and the complete work geometry. */
  export type ICycles = Omit<IAutoMovieMotionHumanTool.ICycles, "count" | "tool" | "on"> & {
    count: number;
    cycleSeconds: number;
    on: IAutoMovieMotionFrameTarget;
    /** Seconds or steady pace from entry to the first work mark. Omit for compiler aimed timing. */
    approach?: ReachTiming;
    /** Seconds or steady pace to return after the final cycle. Omit for compiler transport timing. */
    recover?: ReachTiming;
  } & (
    | { tool: "hammer"; windup: number }
    | { tool: "saw"; from: IAutoMovieMotionFrameTarget; to: IAutoMovieMotionFrameTarget }
    | { tool: "screwdriver"; turn: number }
    | {
        tool: "stir";
        path: Extract<IAutoMovieMotionHumanRepeat.IStroke, { type: "trace" }>["path"];
        /** Authored working-point orientation/position offset in the `on` frame (e.g. +112.5° X for a downward-inclined shaft). */
        offset?: IAutoMovieRigidTransform;
      }
  );

  /** A shared stroke drives the work phase and its numbered contacts. */
  export function cycles(
    props: ICycles,
  ): IAutoMovieMotionHumanTimedOperation<Phase, IAutoMovieMotionHumanPartReachArm<Phase | "end">> {
    const { goal, ...cycles } = describeStroke(props);
    const { stroke, count } = cycles;
    const face: IAutoMovieMotionFrameTarget = { type: "site", entity: props.prop, site: "face" };
    const travel = { type: "frames", from: face, to: goal.target } as const;
    const approachLength: IAutoMovieMotionHumanPhases.Length = props.approach === undefined
      ? { type: "aimed", reach: travel, target: 0 }
      : typeof props.approach === "number"
        ? props.approach
        : { type: "transport", reach: travel, pace: props.approach };
    const recoverLength: IAutoMovieMotionHumanPhases.Length = props.recover === undefined
      ? { type: "transport", reach: travel }
      : typeof props.recover === "number"
        ? props.recover
        : { type: "transport", reach: travel, pace: props.recover };
    return {
      clock: {
        phases: [
          {
            name: "approach",
            length: approachLength,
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
            length: recoverLength,
          },
        ],
        ...(props.manner === undefined ? {} : { manner: props.manner }),
      },
      operation: {
        type: "reachArm",
        props: {
          side: props.side,
          ...(props.tool === "hammer" ? { recourse: ["lean"] } : {}),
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
    ): IAutoMovieMotionHumanPartReachArm<LongPhase | "end">["props"] {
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

  /** Seconds from one contact to the next. */
  cycleSeconds: number;
}

/** Bind the same physical face to the work mark and the repeated stroke. */
function describeStroke(props: AutoMovieMotionHumanTool.ICycles): IHumanToolStroke {
  const { prop, on, count, cycleSeconds } = props;
  const effector: IAutoMovieMotionHumanEffectorHeld = {
    type: "held", prop, site: "face",
    ...(props.tool === "stir" ? { axis: { from: "grip", to: "face" } } : {}),
  };
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector, target: on, align: props.tool === "stir" ? "frame" : "contact",
    ...(props.tool === "stir" && props.offset !== undefined ? { offset: props.offset } : {}),
  };
  const work = { goal, count, cycleSeconds };
  switch (props.tool) {
    case "hammer":
      return { ...work, stroke: { type: "pivot", goal: on, about: "wrist", angle: props.windup } };
    case "saw":
      return {
        ...work,
        stroke: {
          type: "between",
          from: { ...goal, target: props.from },
          to: { ...goal, target: props.to },
        },
      };
    case "screwdriver":
      return { ...work, stroke: { type: "twist", effector, angle: props.turn } };
    case "stir":
      return { ...work, stroke: { type: "trace", effector, path: props.path, frame: on } };
  }
}
