import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCrabWalk,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanLogRoll,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartCrawl,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTurnOver,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import type { DistributedOmit } from "../../../internal/gesture/DistributedOmit";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

/** Floor transfers, locomotion and rolls on one performer's action track. */
export namespace AutoMovieMotionHumanFloor {
  /** Durations in seconds. Omit the hold to leave at the final contact. */
  export interface ICrawlDown {
    toPalms: number;
    settle: number;
    hold?: number;
  }

  /** Plant both palms and settle onto hands and knees at fixed film times. */
  export function crawlDown(props: ICrawlDown): IAutoMovieMotionHumanPlay {
    const hold: boolean = props.hold !== undefined && props.hold !== 0;
    return play("crawlDown", AutoMovieMotionHumanBase.crawlDown({
      start: "start", palms: "palms", end: "down", posture: "quadruped",
    }), {
      phases: [
        { name: "lower", length: props.toPalms, fixed: true, event: false },
        { name: "palms", length: props.settle, fixed: true },
        ...(props.hold === undefined || props.hold === 0 ? [] : [
          { name: "down", length: props.hold, fixed: true, still: true },
        ]),
      ],
      ...(hold ? {} : { names: { end: "down" } }),
    });
  }

  /** Cycle count and optional performance manner. */
  export interface ICrawl {
    count: number;
    /** Metres per complete cycle and metres above the floor at mid-swing. */
    stride: number;
    lift: number;
    /** Entry and full cycle, in seconds. */
    lower: number;
    cycle: number;
    manner?: IAutoMovieMotionManner;
  }

  /** Travel on hands and knees, each hand with the opposite knee. */
  export function crawl(props: ICrawl): IAutoMovieMotionHumanPlay {
    return gait("crawl", props, { rear: "knee", pairing: "diagonal" });
  }

  /** Travel on hands and feet, knees clear of the floor. */
  export function bearCrawl(props: ICrawl): IAutoMovieMotionHumanPlay {
    return gait("bearCrawl", props, { rear: "foot", pairing: "diagonal" });
  }

  /**
   * Reach out with both hands, draw both feet in after them and stand in `rise` seconds.
   *
   * @todo Waits for a crawl that takes the order of its limbs. Then `pairing: "paired"`
   *   becomes an order in which one hand follows the other, and one foot the other.
   */
  export function inchworm(
    { rise, ...props }: ICrawl & { rise: number },
  ): IAutoMovieMotionHumanPlay {
    return gait("inchworm", props, { rear: "foot", pairing: "paired" }, rise);
  }

  /** Move chest up on the hands and feet. */
  export function crabWalk(props: IAutoMovieMotionHumanCrabWalk.IParams &
    Pick<ICrawl, "lower" | "cycle" | "lift" | "count">): IAutoMovieMotionHumanPlay {
    const { operation, clock } = AutoMovieMotionHumanBase.prepareCrabWalk(
      props,
    );
    return play("crabWalk", operation, { ...clock, names: { end: "arrived" } });
  }

  /** A longitudinal roll over the entered lying base. */
  export function logRoll(
    props: IAutoMovieMotionHumanLogRoll,
  ): IAutoMovieMotionHumanPlay {
    const { clock, operation } = AutoMovieMotionHumanBase.prepareLogRoll(props);
    return {
      name: "logRoll",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.lie(),
        parts: [
          { type: "input", operation: "tumble", name: "body", over: ["base"] },
        ],
        policy: {},
      },
      binding: {
        timing: { ...clock, names: { end: ["rolled", "settled"] } },
        operands: { body: operation },
      },
    };
  }

  /** Time in seconds to reach each successive posture and hold the last one. */
  export interface ITransfer {
    stage: number;
    hold: number;
    manner?: IAutoMovieMotionManner;
    on?: IAutoMovieMotionFrameTarget;
  }

  /** A transfer that starts on the feet and takes the knees down first. */
  export interface IStandingTransfer extends ITransfer {
    /** Seconds from standing until both knees bear. */
    kneel: number;
    /** The knee that lands first. Both land together when absent. */
    lead?: AutoMovieHumanSide;
  }

  /** The hip a body sits down on, after the palm of the same side bears. */
  export interface IHip {
    side: AutoMovieHumanSide;
  }

  /**
   * The posture a descent ends in. Face down is reached over both hands and a
   * side over its own hip. Every other posture states the hip it is reached over.
   */
  export type IRest =
    | { kind: "prone" | "lateralLeft" | "lateralRight" }
    | (IHip & { kind: Exclude<IAutoMovieMotionHumanLieDown.Position, "prone" | "lateralLeft" | "lateralRight"> });

  /** A transfer and the height it starts from. */
  export type IDescent =
    | (IStandingTransfer & { from: "standing" })
    | (ITransfer & { from: "low" });

  /** One posture on the way down and what touches the floor on the way to it. */
  export type IDescentStep = DistributedOmit<IAutoMovieMotionHumanBase.IFloorStage<string>, "time"> & {
    /** The instant at which its supports bear. Every step has its own. */
    name: string;

    /** Seconds from the step before it, or from the entry. */
    seconds: number;
  };

  /** A way down over any postures, and the stay in the last one. */
  export interface IGoDown {
    route: readonly [IDescentStep, ...IDescentStep[]];

    /** Seconds in the last posture; the act ends on arrival at 0. */
    hold: number;
    manner?: IAutoMovieMotionManner;

    /** The surface the body goes down on; the floor when absent. */
    on?: IAutoMovieMotionFrameTarget;
  }

  /** Go down over the stated postures in turn. `settled` is the arrival in the last one. */
  export function goDown(props: IGoDown): IAutoMovieMotionHumanPlay {
    return descend("goDown", props);
  }

  /** Reverse the floor rise sequence of VanSant (1988, Phys Ther 68:185). */
  export function lieDown(props: IDescent & IRest): IAutoMovieMotionHumanPlay {
    const { kind, stage, hold, manner, on } = props;
    const rest: IDescentStep = kind === "sitSide"
      ? overHip(props.side, kind, stage)
      : { posture: kind, name: kind, seconds: stage };
    // From standing the knees take the floor first: a straight descent to the
    // seat leaves the pelvis behind the feet before a hand can reach the ground.
    const knees: IDescentStep[] = props.from !== "standing"
      ? []
      : [
          {
            posture: "kneel",
            name: "kneeContact",
            seconds: props.kneel,
            ...(props.lead === undefined ? {} : { lead: props.lead }),
          },
        ];
    const between: IDescentStep[] = kind === "sitSide"
      ? []
      : kind === "prone"
        ? [{ posture: "quadruped", name: "handsDown", seconds: stage }]
        : [
            overHip(
              "side" in props
                ? props.side
                : kind === "lateralLeft"
                  ? "left"
                  : "right",
              "seatContact",
              stage,
            ),
          ];
    const [first, ...others] = [...knees, ...between];
    return descend("lieDown", {
      route: first === undefined ? [rest] : [first, ...others, rest],
      hold,
      ...(manner === undefined ? {} : { manner }),
      ...(on === undefined ? {} : { on }),
    });
  }

  /** Sit onto one hip beside its palm, the feet folded to the other side. */
  export function overHip(
    side: AutoMovieHumanSide,
    name: string,
    seconds: number,
  ): IDescentStep {
    return side === "left"
      ? {
          posture: "sitSide",
          name,
          seconds,
          legs: "right",
          touches: ["palmLeft", "hipLeft"],
        }
      : {
          posture: "sitSide",
          name,
          seconds,
          legs: "left",
          touches: ["palmRight", "hipRight"],
        };
  }

  /** Go down from standing to a lying or seated posture and stay in it for `hold` seconds. */
  export function lieStill(
    props: IStandingTransfer & IRest,
  ): IAutoMovieMotionHumanPlay {
    return lieDown({ ...props, from: "standing" });
  }

  /** Sit with the legs extended. */
  export function sitOnFloor(
    props: IStandingTransfer & IHip,
  ): IAutoMovieMotionHumanPlay {
    return lieStill({ ...props, kind: "sitLong" });
  }

  /** Sit with crossed legs. */
  export function sitCrossLegged(
    props: IStandingTransfer & IHip,
  ): IAutoMovieMotionHumanPlay {
    return lieStill({ ...props, kind: "sitCrossed" });
  }

  /** Sit on one hip with the feet folded to the other side. */
  export function sitSideways(
    props: IStandingTransfer & IHip,
  ): IAutoMovieMotionHumanPlay {
    return lieStill({ ...props, kind: "sitSide" });
  }

  /** Turn in place on the floor or on a named surface. */
  export function turnOver(
    props: ITransfer & (
      | { to: "prone" | "supine"; via: AutoMovieHumanSide }
      | { to: "lateralLeft" | "lateralRight" }
    ),
  ): IAutoMovieMotionHumanPlay {
    const { to, stage: seconds, hold, manner, on } = props;
    const last: IDescentStep = { posture: to, name: to, seconds };
    const side: IAutoMovieMotionHumanTurnOver.Position | undefined = !("via" in props)
      ? undefined
      : props.via === "left"
        ? "lateralLeft"
        : "lateralRight";
    return descend("turnOver", {
      route: side === undefined
        ? [last]
        : [{ posture: side, name: side, seconds }, last],
      hold,
      ...(manner === undefined ? {} : { manner }),
      ...(on === undefined ? {} : { on }),
    });
  }

  /** The side transfer, optional roll onto the back and final hold. */
  export function lieOnSurface(
    props: Omit<ITransfer, "on"> & {
      prop: string;
      surface?: string;
      edge: string;
      position: "supine" | "lateral";
      rise: boolean;
    },
  ): IAutoMovieMotionHumanPlay {
    const { prop, edge, surface, position, rise, stage: seconds } = props;
    const times: string[] = [];
    if (position === "supine") times.push("lateral");
    const arrival: string = rise ? "seated" : position;
    times.push(arrival);
    return play(
      "lieOnSurface",
      AutoMovieMotionHumanBase.lieOn({
        prop,
        edge,
        position,
        rise,
        start: "start",
        times,
        ...(surface === undefined ? {} : { surface }),
      }),
      transferClock(
        times.map((name) => ({ name, seconds })),
        props,
      ),
    );
  }

  /** Each stance names the posture reached and the seconds taken to reach it. */
  export type IRiseStep = Omit<AutoMovieMotionHumanBase.IRiseStage<string>, "time"> & {
    seconds: number;
  };

  /** Finish a sequence of support changes with both feet on the floor. */
  export function getUp(props: {
    lead: AutoMovieHumanSide;
    route: readonly [...IRiseStep[], IRiseStep & { stage: "stood" }];
    manner?: IAutoMovieMotionManner;
  }): IAutoMovieMotionHumanPlay {
    const { route, lead, manner } = props;
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [];
    const stages: AutoMovieMotionHumanBase.IRiseStage<string>[] = [];
    let name: string = "rising";
    for (const { stage, posture, seconds } of route) {
      phases.push({ name, length: seconds });
      name = stage === "stood" ? "standing" : stage;
      stages.push({ time: name, stage, posture });
    }
    return play(
      "getUp",
      AutoMovieMotionHumanBase.getUp({
        start: "start",
        lead,
        route: stages,
      }),
      {
        phases,
        names: { end: "standing" },
        ...(manner === undefined ? {} : { manner }),
      },
    );
  }

  /** The tuck and durations from entry to tuck, crown, landing and recovery. */
  export interface IRoll {
    tuck: NonNullable<IAutoMovieMotionHumanBase.ITumble["posture"]>;
    crouch: number;
    invert: number;
    land: number;
    rise: number;
  }

  /** Roll forward over the back. */
  export function forwardRoll(props: IRoll): IAutoMovieMotionHumanPlay {
    return roll({ ...props, direction: "forward" });
  }

  /** Roll backward over the back. */
  export function backwardRoll(props: IRoll): IAutoMovieMotionHumanPlay {
    return roll({ ...props, direction: "backward" });
  }

  /** Tuck, turn once and return to standing. */
  export function roll(
    props: IRoll & { direction: "forward" | "backward" },
  ): IAutoMovieMotionHumanPlay {
    return play(
      "roll",
      AutoMovieMotionHumanBase.roll({
        direction: props.direction,
        tuck: props.tuck,
        start: "start",
        tucked: "tucked",
        rolled: "rolled",
        risen: "risen",
      }),
      {
        phases: [
          { name: "crouch", length: props.crouch },
          { name: "tucked", length: props.invert },
          { name: "over", length: props.land },
          { name: "rolled", length: props.rise },
        ],
        names: { end: "risen" },
      },
    );
  }

  /** Count whole cycles. The compiler times entry and travel on the same crawl. */
  function gait(
    name: string, props: ICrawl, limbs: Pick<IAutoMovieMotionHumanPartCrawl.IFaceDown, "rear" | "pairing">, rise?: number,
  ): IAutoMovieMotionHumanPlay {
    const { count, manner, stride, lift, lower, cycle } = props;
    const operation = AutoMovieMotionHumanBase.crawl({
      ...limbs,
      chest: "down",
      count,
      stride,
      lift,
      start: "start",
      settled: "down",
      ...(rise === undefined ? { end: "end" } : { end: "rising", exit: "standing" }),
    });
    return play(name, operation, {
      phases: [
        { name: "lower", event: false, length: lower },
        {
          name: "down",
          length: {
            type: "paced",
            amount: count,
            pace: { amount: 1, seconds: cycle },
          },
        },
        ...(rise === undefined ? [] : [{ name: "rising", length: rise }]),
      ],
      ...(manner === undefined ? {} : { manner }),
    });
  }

  function descend(name: string, props: IGoDown): IAutoMovieMotionHumanPlay {
    return play(
      name,
      AutoMovieMotionHumanBase.lieDown({
        start: "start",
        route: props.route.map(({ name: time, seconds: _, ...stage }) => ({
          ...stage,
          time,
        })),
        ...(props.on === undefined ? {} : { on: props.on }),
      }),
      transferClock(props.route, props),
    );
  }

  /** Each phase leads to the next arrival, and the last one is the stay. */
  function transferClock(
    route: readonly Pick<IDescentStep, "name" | "seconds">[],
    props: Pick<IGoDown, "hold" | "manner">,
  ): IAutoMovieMotionHumanPhases.ISequence<string, string> {
    const arrival: string = route[route.length - 1]!.name;
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = route.map(
      ({ seconds }, index) =>
        index === 0
          ? { name: "moving", length: seconds, event: false }
          : { name: route[index - 1]!.name, length: seconds },
    );
    if (props.hold !== 0)
      phases.push({ name: arrival, length: props.hold, still: true });
    return {
      phases,
      names: props.hold === 0
        ? { end: [arrival, "settled"] }
        : { [arrival]: "settled" },
      ...(props.manner === undefined ? {} : { manner: props.manner }),
    };
  }

  function play(
    name: string,
    body: IAutoMovieMotionHumanOperand<string>,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: body.type, name: "body" },
        parts: [],
        policy: {},
      },
      binding: { timing, operands: { body } },
    };
  }
}
