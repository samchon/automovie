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
  IAutoMovieMotionManner,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

type Phase = "approach" | "ready" | "recover";
type LongPhase = Phase | `${AutoMovieMotionHumanTool.IKey["name"]}${number}`;

/** Repeated work with a tool the performer holds by its grip. */
export namespace AutoMovieMotionHumanTool {
  /** Explicit seconds or a steady pace over the compiler-measured tool travel. */
  export type ReachTiming = number | IAutoMovieMotionHumanPhasesPaced.IPace;

  /** One repeated stroke intent over the work mark. */
  export type StrokeIntent =
    | { type: "pivot"; angle: number; about?: "wrist" }
    | { type: "between"; from: IAutoMovieMotionFrameTarget; to: IAutoMovieMotionFrameTarget }
    | { type: "twist"; angle: number }
    | {
        type: "trace";
        path: Extract<IAutoMovieMotionHumanRepeat.IStroke, { type: "trace" }>["path"];
      };

  /** State a cycle period in seconds, the stroke intent and the complete work geometry. */
  export interface ICycles {
    /** The hand that holds the tool. */
    side: AutoMovieHumanSide;
    /** The held tool's prop subject, with a `grip` and working site. */
    prop: string;
    /** Working site on `prop`; `"face"` when absent. */
    site?: string;
    /** Optional tool axis constrained between two sites on `prop`. */
    axis?: IAutoMovieMotionHumanEffectorHeld["axis"];
    /** The work mark. */
    on: IAutoMovieMotionFrameTarget;
    /** How the working site meets `on`; `"contact"` when absent. */
    align?: IAutoMovieMotionHumanEffectorGoal["align"];
    /** Authored working-point orientation/position offset in the `on` frame. */
    offset?: IAutoMovieRigidTransform;
    /** Optional contact freedom at `on` (e.g. slab spin around the local normal). */
    freedom?: IAutoMovieMotionHumanEffectorGoal["freedom"];
    /** The repeated stroke intent. */
    stroke: StrokeIntent;
    /** How many cycles. */
    count: number;
    /** Seconds from one contact to the next. */
    cycleSeconds: number;
    /** How it is performed. */
    manner?: IAutoMovieMotionManner;
    /** Seconds or steady pace from entry to the first work mark. Omit for compiler aimed timing. */
    approach?: ReachTiming;
    /** Seconds or steady pace to return after the final cycle. Omit for compiler transport timing. */
    recover?: ReachTiming;
  }

  /** A shared stroke drives the work phase and its numbered contacts. */
  export function cycles(
    props: ICycles,
  ): IAutoMovieMotionHumanTimedOperation<Phase, IAutoMovieMotionHumanPartReachArm<Phase | "end">> {
    const site: string = props.site ?? "face";
    const effector: IAutoMovieMotionHumanEffectorHeld = {
      type: "held",
      prop: props.prop,
      site,
      ...(props.axis === undefined ? {} : { axis: props.axis }),
    };
    const goal: IAutoMovieMotionHumanEffectorGoal = {
      effector,
      target: props.on,
      align: props.align ?? "contact",
      ...(props.offset === undefined ? {} : { offset: props.offset }),
      ...(props.freedom === undefined ? {} : { freedom: props.freedom }),
    };
    const stroke: IAutoMovieMotionHumanRepeat.IStroke =
      props.stroke.type === "pivot"
        ? { type: "pivot", goal: props.on, about: props.stroke.about ?? "wrist", angle: props.stroke.angle }
        : props.stroke.type === "between"
          ? {
              type: "between",
              from: { ...goal, target: props.stroke.from },
              to: { ...goal, target: props.stroke.to },
            }
          : props.stroke.type === "twist"
            ? { type: "twist", effector, angle: props.stroke.angle }
            : { type: "trace", effector, path: props.stroke.path, frame: props.on };
    const face: IAutoMovieMotionFrameTarget = { type: "site", entity: props.prop, site };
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
                  stroke,
                  count: props.count,
                  cycleSeconds: props.cycleSeconds,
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
          stages: [
            { type: "goal", goal, start: "ready" },
            {
              type: "stroke",
              stroke,
              effector: goal.effector,
              count: props.count,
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
