import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCrabWalk,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanLogRoll,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanTurnOver,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanBalance } from "../../../primitives/human/authoring/balance/AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Floor transfers, locomotion and rolls on one performer's action track. */
export namespace AutoMovieMotionHumanFloor {
  export type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

  /** Durations in seconds. Omit the hold to leave at the final contact. */
  export interface ICrawlDown {
    toPalms: number;
    settle: number;
    hold?: number;
  }

  /** Plant both palms and settle onto hands and knees at fixed film times. */
  export function crawlDown(props: ICrawlDown): IPlay {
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

  /** Count whole cycles. The compiler times entry and travel on the same crawl. */
  export function crawl(props: ICrawl & { kind: IAutoMovieMotionHumanCrawl.Kind }): IPlay {
    const { kind, count, manner, stride, lift, lower, cycle, rise } = props;
    const rear = kind === "knees" ? "knee" : "foot";
    const pairing = kind === "inchworm" ? "paired" : "diagonal";
    const rising = kind === "inchworm" && rise !== undefined;
    const exit = rising ? "standing" : rear === "knee" ? "kneeling" : "crouched";
    const operation = AutoMovieMotionHumanBase.crawl({
      chest: "down", kind, rear, pairing, exit, count, stride, lift, start: "start", settled: "down",
      end: rising ? "rising" : "end",
    });
    return play("crawl", operation, {
      phases: [
        { name: "lower", event: false, length: lower },
        { name: "down", length: cycle * count },
        ...(rising ? [{ name: "rising", length: rise }] : []),
      ],
      ...(manner === undefined ? {} : { manner }),
    }, props.balance);
  }

  /** Cycle count and optional performance manner. */
  export interface ICrawl {
    count: number;
    /** Metres per complete cycle and metres above the floor at mid-swing. */
    stride: number;
    lift: number;
    /** Entry, full cycle and optional return to standing, in seconds. */
    lower: number;
    cycle: number;
    rise?: number;
    balance?: IAutoMovieMotionHumanBalance.IKeep;
    manner?: IAutoMovieMotionManner;
  }

  /** Travel on hands and feet, knees clear of the floor. */
  export function bearCrawl(props: ICrawl): IPlay {
    return crawl({ ...props, kind: "bear" });
  }

  /** Walk the hands out, draw the feet in and stand. */
  export function inchworm(props: ICrawl & { rise: number }): IPlay {
    return crawl({ ...props, kind: "inchworm" });
  }

  /** Move chest up on the hands and feet. */
  export function crabWalk(props: IAutoMovieMotionHumanCrabWalk.IParams &
    Pick<ICrawl, "lower" | "cycle" | "lift" | "count">): IPlay {
    const { operation, clock } = AutoMovieMotionHumanBase.prepareCrabWalk(props);
    return play("crabWalk", operation, { ...clock, names: { end: "arrived" } });
  }

  /** A longitudinal roll over the entered lying base. */
  export function logRoll(props: IAutoMovieMotionHumanLogRoll): IPlay {
    const { clock, operation } = AutoMovieMotionHumanBase.prepareLogRoll(props);
    return {
      name: "logRoll",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.lie(),
        parts: [{ type: "input", operation: "tumble", name: "body", over: ["base"] }],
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

  /** Reverse the floor rise sequence of VanSant (1988, Phys Ther 68:185). */
  export function lieDown(
    props: ITransfer & { kind: IAutoMovieMotionHumanLieDown.Position; from: "standing" | "low" },
  ): IPlay {
    const route: IAutoMovieMotionHumanBase.IFloorStage<string>[] = [];
    // From standing the knees take the floor first: a straight descent to the
    // seat leaves the pelvis behind the feet before a hand can reach the ground.
    if (props.from === "standing") route.push({ posture: "kneel", time: "kneeContact" });
    if (props.kind === "prone") {
      route.push({ posture: "quadruped", time: "handsDown" });
    } else {
      route.push({ posture: "sit", time: "seatContact" });
      if (props.kind === "lateralLeft" || props.kind === "lateralRight")
        route.push({ posture: "supine", time: "supine" });
    }
    route.push({ posture: props.kind, time: props.kind });
    return descend("lieDown", props, route, props.kind);
  }

  /** Hold the chosen lying or seated posture for the authored interval. */
  export function lieStill(
    props: ITransfer & { kind: IAutoMovieMotionHumanLieDown.Position },
  ): IPlay {
    return lieDown({ ...props, from: "standing" });
  }

  /** Sit with the legs extended. */
  export function sitOnFloor(props: ITransfer): IPlay {
    return lieStill({ ...props, kind: "sitLong" });
  }

  /** Sit with crossed legs. */
  export function sitCrossLegged(props: ITransfer): IPlay {
    return lieStill({ ...props, kind: "sitCrossed" });
  }

  /** Sit with the legs folded to one side. */
  export function sitSideways(props: ITransfer): IPlay {
    return lieStill({ ...props, kind: "sitSide" });
  }

  /** Turn in place on the floor or on a named surface. */
  export function turnOver(
    props: ITransfer & (
      | { to: "prone" | "supine"; via: AutoMovieHumanSide }
      | { to: "lateralLeft" | "lateralRight" }
    ),
  ): IPlay {
    const route: IAutoMovieMotionHumanBase.IFloorStage<string>[] = [];
    if ("via" in props) {
      const posture: IAutoMovieMotionHumanTurnOver.Position =
        props.via === "left" ? "lateralLeft" : "lateralRight";
      route.push({ posture, time: posture });
    }
    route.push({ posture: props.to, time: props.to });
    return descend("turnOver", props, route, props.to);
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
  ): IPlay {
    const { prop, edge, surface, position, rise } = props;
    const times: string[] = [];
    if (position === "supine") times.push("lateral");
    const arrival: string = rise ? "seated" : position;
    times.push(arrival);
    return play("lieOnSurface", AutoMovieMotionHumanBase.lieOn({
      prop, edge, position, rise, start: "start", times,
      ...(surface === undefined ? {} : { surface }),
    }), transferClock(props, times, arrival));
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
  }): IPlay {
    const { route, lead, manner } = props;
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [];
    const stages: AutoMovieMotionHumanBase.IRiseStage<string>[] = [];
    let name: string = "rising";
    for (const { stage, posture, seconds } of route) {
      phases.push({ name, length: seconds });
      name = stage === "stood" ? "standing" : stage;
      stages.push({ time: name, stage, posture });
    }
    return play("getUp", AutoMovieMotionHumanBase.getUp({
      start: "start", lead, route: stages,
    }), {
      phases,
      names: { end: "standing" },
      ...(manner === undefined ? {} : { manner }),
    });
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
  export function forwardRoll(props: IRoll): IPlay {
    return roll({ ...props, direction: "forward" });
  }

  /** Roll backward over the back. */
  export function backwardRoll(props: IRoll): IPlay {
    return roll({ ...props, direction: "backward" });
  }

  /** Tuck, turn once and return to standing. */
  export function roll(props: IRoll & { direction: "forward" | "backward" }): IPlay {
    return play("roll", AutoMovieMotionHumanBase.roll({
      direction: props.direction,
      tuck: props.tuck,
      start: "start", tucked: "tucked", rolled: "rolled", risen: "risen",
    }), {
      phases: [
        { name: "crouch", length: props.crouch },
        { name: "tucked", length: props.invert },
        { name: "over", length: props.land },
        { name: "rolled", length: props.rise },
      ],
      names: { end: "risen" },
    });
  }

  function descend(
    name: string,
    props: ITransfer,
    route: readonly IAutoMovieMotionHumanBase.IFloorStage<string>[],
    arrival: string,
  ): IPlay {
    return play(name, AutoMovieMotionHumanBase.lieDown({
      start: "start", route,
      ...(props.on === undefined ? {} : { on: props.on }),
    }), transferClock(props, route.map(({ time }) => time), arrival));
  }

  function transferClock(
    props: ITransfer,
    times: readonly string[],
    arrival: string,
  ): IAutoMovieMotionHumanPhases.ISequence<string, string> {
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      { name: "moving", length: props.stage, event: false },
    ];
    for (const time of times)
      if (time !== arrival) phases.push({ name: time, length: props.stage });
    if (props.hold !== 0)
      phases.push({ name: arrival, length: props.hold, still: true });
    return {
      phases,
      names: props.hold === 0 ? { end: [arrival, "settled"] } : { [arrival]: "settled" },
      ...(props.manner === undefined ? {} : { manner: props.manner }),
    };
  }

  function play(
    name: string,
    body: IAutoMovieMotionHumanOperand<string>,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    balance?: IAutoMovieMotionHumanBalance.IKeep,
  ): IPlay {
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: body.type, name: "body" },
        parts: balance === undefined ? [] : [
          { type: "input", operation: "balanceKeep", name: "balance", over: ["base"] },
        ],
        policy: {},
      },
      binding: {
        timing,
        operands: {
          body,
          ...(balance === undefined ? {} : { balance: AutoMovieMotionHumanBalance.keep(balance) }),
        },
      },
    };
  }
}
