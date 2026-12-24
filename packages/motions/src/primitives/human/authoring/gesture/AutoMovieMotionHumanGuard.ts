import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPhasesEntered,
  IAutoMovieMotionHumanSideRuleStance,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";

/** A guard on the authored or entered lead, with explicit foot and glove targets. */
export namespace AutoMovieMotionHumanGuard {
  /** One lead's foot placements and signed trunk turn in degrees. */
  export interface IStance {
    lead: IAutoMovieMotionFrameTarget;
    rear: IAutoMovieMotionFrameTarget;
    turn: number;
  }

  /** Grounded guard parameters independent of any named combat style. */
  export interface ITake<
    Instant extends string,
  > extends Omit<IAutoMovieMotionHumanGuard.ITake<Instant>, "facing"> {
    targets: Readonly<Record<AutoMovieHumanSide, IStance>>;
    depth: IAutoMovieMotionHumanTrunk.Depth;
    tuck: number;
    /** Stated swing clearance for both steps. Omit only with a sourced step.clearance. */
    lift?: IAutoMovieMotionHumanBase.IFootwork<Instant>["lift"];
    bounce?: Omit<NonNullable<IAutoMovieMotionHumanBase.IFootwork<Instant>["bounce"]>, "start" | "end">;
  }

  /** Land the rear foot, then the lead foot. Hold the knee depth, neck tuck and shoulder turn. */
  export function take<Instant extends string>(
    props: ITake<Instant>,
  ): readonly IAutoMovieMotionHumanOperand<Instant>[] {
    const { start, time, end, holdEnd, depth, bounce } = props;
    const turn = { start, end: holdEnd, rise: { start, end }, fall: 0 };
    return [
      byLead(props.lead, (side) => ({
        type: "footwork",
        props: {
          start,
          end: holdEnd,
          ...(props.lift === undefined ? {} : { lift: props.lift }),
          steps: [
            {
              side: side === "left" ? "right" : "left",
              leave: start,
              time,
              point: "sole",
              target: props.targets[side].rear,
            },
            {
              side,
              leave: time,
              time: end,
              point: "sole",
              target: props.targets[side].lead,
            },
          ],
          sink: [
            { time: end, depth },
            { time: holdEnd, depth },
          ],
          ...(bounce === undefined ? {} : { bounce: { ...bounce, start: end, end: holdEnd } }),
        },
      })),
      { type: "add", props: { ...turn, angles: { neck: [props.tuck, 0, 0] } } },
      byLead(props.lead, (side) => ({
        type: "trunkTurn",
        props: {
          ...turn,
          by: { type: "yaw", degrees: props.targets[side].turn },
          righting: true,
        },
      })),
    ];
  }

  /** Each glove follows its target live, including head-relative sites. */
  export interface IGlove {
    fist: IAutoMovieMotionFrameTarget;
    elbow?: IAutoMovieMotionFrameTarget;
  }

  export interface IHold<
    Instant extends string,
  > extends Omit<IAutoMovieMotionHumanGuard.IHold<Instant>, "style"> {
    targets: Readonly<Record<AutoMovieHumanSide, { lead: IGlove; rear: IGlove }>>;
  }

  /** Keep one glove up while the other strikes, or guard with both hands. */
  export function hold<Instant extends string>(
    props: IHold<Instant>,
  ): IAutoMovieMotionHumanOperand<Instant> {
    return byLead<Instant>(props.lead, (lead) => {
      function arm(
        side: AutoMovieHumanSide,
      ): IAutoMovieMotionHumanPartReachArm<Instant>["props"] {
        const { fist, elbow } = props.targets[lead][side === lead ? "lead" : "rear"];
        return {
          side, shape: "fist", start: props.start,
          ...(elbow === undefined ? {} : { elbow: { type: "pole", target: elbow } }),
          stages: [{
            type: "goal",
            goal: {
              effector: { type: "hand", side, surface: "fist" },
              target: fist, align: "frame", track: "live",
            },
            start: props.ready ?? props.start, end: props.end,
          }],
        };
      }
      if (props.hand === undefined)
        return { type: "reachBoth", props: { left: arm("left"), right: arm("right") } };
      const rear = lead === "left" ? "right" : "left";
      const side = props.hand === "lead" ? lead : props.hand === "rear" ? rear : props.hand;
      return { type: "reachArm", props: arm(side) };
    });
  }

  /**
   * Name a side by the stance the performer is entered in.
   *
   * @param foot The foot that stands farther along the heading, or the other.
   */
  export function stance(
    foot: IAutoMovieMotionHumanSideRuleStance["foot"],
  ): IAutoMovieMotionHumanSideRuleStance {
    return { type: "stance", foot };
  }

  /**
   * Place a virtual opponent for a blow thrown at nobody. Strike it with the
   * outcome `extend`.
   *
   * @param at Its height line and range; the middle line at the blow's own range
   *   when absent.
   */
  export function opponent(
    at: IAutoMovieMotionHumanGuard.IOpponent = {},
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "surfacePatch",
      of: { kind: "none", ...at },
      placement: { type: "offset", up: 0, out: 0 },
    };
  }

  /**
   * Time a blow from its launch to its contact. In a combination the contact
   * follows the one before it by the interval of the hands used.
   *
   * @param props The family, the hand, the lone delivery and the intervals.
   * @todo Waits for an interval that reads the contact before it from the hands, not
   *   from a family by name. Then a blow of any action joins the combination.
   */
  export function delivery(
    props: IAutoMovieMotionHumanGuard.IDelivery,
  ): IAutoMovieMotionHumanPhasesEntered {
    return {
      type: "entered",
      family: props.family,
      event: props.contact,
      interval: {
        limb: "hand",
        side: props.side,
        same: { type: "range", range: props.intervals.same },
        alternating: { type: "range", range: props.intervals.alternating },
      },
      ...(props.share === undefined ? {} : { share: props.share }),
      least: props.least,
      otherwise: { type: "range", range: props.lone },
    };
  }

  function byLead<Instant extends string>(
    lead: AutoMovieHumanSide | undefined,
    declare: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand<Instant>,
  ): IAutoMovieMotionHumanOperand<Instant> {
    return lead === undefined
      ? {
          type: "sided",
          by: stance("lead"),
          left: declare("left"),
          right: declare("right"),
        }
      : declare(lead);
  }
}
