import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanDrawFromCarrier,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartCustodyPlace,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesAimed,
  IAutoMovieMotionHumanPhasesPaced,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPour,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPutDown,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** One-hand acquisition, placement and use of named prop sites. */
export namespace AutoMovieMotionHumanHandling {
  export type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

  /** Explicit seconds or a steady pace over the compiler-measured travel. */
  export type ReachTiming = number | IAutoMovieMotionHumanPhasesPaced.IPace;

  function timedReach(
    authored: ReachTiming | undefined,
    aimed: IAutoMovieMotionHumanPhasesAimed,
  ): IAutoMovieMotionHumanPhases.Length {
    if (authored === undefined) return aimed;
    return typeof authored === "number"
      ? authored
      : { type: "transport", reach: aimed.reach, pace: authored };
  }

  function action(
    name: string,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    work: readonly IAutoMovieMotionHumanOperand[],
    policy: IPlay["law"]["policy"],
  ): IPlay {
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "work", over: ["base"] }],
        policy,
      },
      binding: { timing, groups: { work } },
    };
  }

  /** A walk can carry the prop once it has cleared its initial support. */
  export function pickUpCuts(carrier = false): IAutoMovieMotionHumanPreparedCuts {
    const lifted: IAutoMovieMotionHumanInterruptRow = {
      window: { start: "lifted", end: 1 }, kind: "inertialize", entry: 0, keep: ["grip"],
    };
    const held: IAutoMovieMotionHumanInterruptRow = {
      ...lifted, window: { start: "gripClosed", end: 1 },
    };
    return {
      stand: [
        { window: { start: 0, end: "gripClosed" }, kind: "inertialize", entry: 0 },
        carrier ? held : lifted,
      ],
      ...(carrier ? { takeFromCarrier: [held] } : {}),
      walk: [lifted],
    };
  }

  /** The hand must finish opening before walking away. */
  export function putDownCuts(): IAutoMovieMotionHumanPreparedCuts {
    const released: IAutoMovieMotionHumanInterruptRow = {
      window: { start: "release", end: 1 }, kind: "inertialize", entry: 0,
    };
    return { stand: [released], walk: [released] };
  }

  export type IPickUp = IAutoMovieMotionHumanPickUp.IParams & {
    hand: AutoMovieHumanSide;
    lift: number;
    /**
     * Seconds or steady pace from entry until the hand meets the handle.
     * Omit for compiler aimed reach timing.
     */
    reach?: ReachTiming;
    /**
     * Seconds to load the closed grip before lifting.
     * Omit for compiler grip timing when lifting, or 0 when lift is 0.
     *
     * @minimum 0
     */
    gripClosed?: number;
    /**
     * Seconds or steady pace to lift the prop clear by `lift`.
     * Omit for compiler aimed lift timing.
     */
    liftOff?: ReachTiming;
    /**
     * Seconds or steady pace to bring the lifted prop to the carry target.
     * Omit for compiler aimed reach timing.
     */
    lifted?: ReachTiming;
    /** Authored carry target frame reached at `upright`. Omit for compiler carry place. */
    carry?: IAutoMovieMotionFrameTarget;
  };

  /** Close at the handle, lift vertically and finish in the carrying posture. */
  export function pickUp(props: IPickUp): IPlay {
    return acquire(props, false);
  }

  /** Allow an extraction to follow the closure on a carrier. */
  export function takeFromCarrier(props: IPickUp): IPlay {
    return acquire(props, true);
  }

  function acquire(props: IPickUp, carrier: boolean): IPlay {
    const { prop, handle, hand: side, lift, along, use, carry } = props;
    const target: IAutoMovieMotionFrameTargetSite = { type: "site", entity: prop, site: handle };
    const reach: IAutoMovieMotionHumanPhasesAimed = {
      type: "aimed",
      reach: { type: "effector", limb: side === "left" ? "leftArm" : "rightArm", side, target },
      target: { type: "grip", target, side },
    };
    const liftAimed: IAutoMovieMotionHumanPhasesAimed = { type: "aimed", reach: lift, target: 0 };
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      { name: "reach", length: timedReach(props.reach, reach), event: false },
    ];
    if (lift === 0)
      phases.push({ name: "gripClosed", length: props.gripClosed ?? 0 }, { name: "lifted", length: 0 });
    else
      phases.push(
        { name: "gripClosed", length: props.gripClosed ?? { type: "default", key: "grip.load" }, still: true },
        { name: "liftOff", length: timedReach(props.liftOff, liftAimed) },
        { name: "lifted", length: timedReach(props.lifted, reach) },
        { name: "upright", length: 0 },
      );
    return action(carrier ? "takeFromCarrier" : "pickUp", { phases }, [{
      type: "gripOn",
      props: {
        target, side, time: "gripClosed", take: true,
        ...(along === undefined ? {} : { along }),
        ...(use === undefined ? {} : { use }),
        ...(lift === 0 ? {} : {
          stages: [
            {
              type: "goal", start: "lifted",
              goal: {
                effector: { type: "held", prop },
                target: {
                  type: "offset", of: { type: "root", entity: prop }, axes: "world",
                  transform: {
                    position: { x: 0, y: lift, z: 0 },
                    rotation: { x: 0, y: 0, z: 0, w: 1 },
                  },
                },
                align: "frame", track: "frozen",
              },
            },
            {
              type: "goal", start: "upright",
              goal: {
                effector: { type: "held", prop, site: handle },
                target: carry ?? { type: "place", name: "carry", side },
              },
            },
          ],
        }),
      },
    }], { family: "pickUp", decisive: "gripClosed", interrupts: pickUpCuts(carrier) });
  }

  export type IPutDown = IAutoMovieMotionHumanPutDown.IParams & {
    hand: AutoMovieHumanSide;
    /**
     * Seconds or steady pace to carry the held prop to the placement target.
     * Omit for compiler aimed timing.
     */
    carry?: ReachTiming;
    /**
     * Seconds from placement to finger release.
     * Omit for compiler grip timing.
     *
     * @minimum 0
     */
    placed?: number;
    /**
     * Seconds or steady pace to withdraw the hand after releasing the prop.
     * Omit for compiler aimed timing.
     */
    release?: ReachTiming;
    /**
     * Measured approach setback distance before seating a worn prop, metres.
     *
     * @minimum 0
     */
    setback?: number;
    /**
     * Measured withdrawal retreat distance after releasing a worn prop, metres.
     *
     * @minimum 0
     */
    retreat?: number;
    /**
     * Seconds from placement to fully open fingers. Omit for compiler grip timing.
     *
     * @minimum 0
     */
    releaseSeconds?: number;
  };

  /** Rest on a world mark, wear on a bone or mount at a socket. */
  export function putDown(props: IPutDown): IPlay {
    const { prop, hand, setback, retreat } = props;
    const distances = {
      ...(setback === undefined ? {} : { setback }),
      ...(retreat === undefined ? {} : { retreat }),
    };
    if (props.on !== undefined) {
      const on: IAutoMovieMotionFrameTarget = { type: "link", link: props.on.bone };
      return place(props, { type: "offset", of: on, transform: props.on.offset }, {
        prop, side: hand, target: { type: "wear", on, offset: props.on.offset },
        ...distances,
      });
    }
    if (props.onto !== undefined) {
      const { prop: entity, point: site, via } = props.onto;
      return place(props, { type: "site", entity, site }, {
        prop, side: hand, target: { type: "mount", entity, site },
        ...(via === undefined ? {} : { via }),
        ...distances,
      });
    }
    const mark: IAutoMovieMotionFrameTarget = {
      type: "world",
      transform: { position: props.to, rotation: props.rotation ?? { x: 0, y: 0, z: 0, w: 1 } },
    };
    const on: IAutoMovieMotionFrameTarget = props.yaw === undefined || props.rotation !== undefined
      ? mark : { type: "proportional", of: mark, axes: "world", yaw: props.yaw };
    return place(props, on, {
      prop, side: hand, target: { type: "rest", on },
      ...(props.rotation !== undefined || props.yaw !== undefined ? {} : {
        freedom: { type: "slab", normal: { x: 0, y: 1, z: 0 }, of: mark },
      }),
      ...distances,
    });
  }

  /** A chain-ready placement with the same clock as a standalone placement. */
  export function putDownPlaying(props: IPutDown): IPlay {
    return putDown(props);
  }

  interface IStop {
    name: string;
    at: IAutoMovieMotionFrameTarget;
    event: boolean;
  }

  /** Traverse the receiver's approach, opening and insertion sites in order. */
  export function putDownAperture(
    props: IAutoMovieMotionHumanCustody.IPutDownAperture & {
      hand: AutoMovieHumanSide;
      carry?: ReachTiming;
      placed?: number;
      release?: ReachTiming;
      releaseSeconds?: number;
      /**
       * Measured withdrawal retreat distance after releasing, metres.
       *
       * @minimum 0
       */
      retreat?: number;
      /** Seconds or steady pace for each stop segment after carry. Omit for compiler aimed timing. */
      stops?: readonly ReachTiming[];
    },
  ): IPlay {
    const { prop, hand, onto } = props;
    const { point, aperture, via, approach = [], insertion = [] } = onto;
    function on(site: string): IAutoMovieMotionFrameTargetSite {
      return { type: "site", entity: onto.prop, site };
    }
    const stops: IStop[] = [
      ...approach.map((site, i) => ({ name: `approach${i + 1}`, at: on(site), event: false })),
      { name: "aperture", at: on(aperture), event: true },
      ...insertion.map((site, i) => ({ name: `insertion${i + 1}`, at: on(site), event: false })),
    ];
    return place(props, on(point), {
      prop, side: hand, target: { type: "mount", entity: onto.prop, site: point },
      ...(via === undefined ? {} : { via }),
      stages: stops.map(({ name, at }) => ({
        type: "goal", start: name,
        goal: {
          effector: { type: "held", prop, ...(via === undefined ? {} : { site: via }) },
          target: at, align: "frame", freedom: { type: "fixed" },
        },
      })),
      setback: 0, retreat: props.retreat ?? { type: "default", key: "place.setback" },
    }, stops, props.stops);
  }

  function place(
    { carry, placed, release, releaseSeconds }: {
      carry?: ReachTiming;
      placed?: number;
      release?: ReachTiming;
      releaseSeconds?: number;
    },
    at: IAutoMovieMotionFrameTarget,
    placement: Omit<IAutoMovieMotionHumanPartCustodyPlace["props"], "start" | "time" | "end">,
    stops: readonly IStop[] = [],
    stopTimings: readonly ReachTiming[] = [],
  ): IPlay {
    const { prop, via } = placement;
    const held: IAutoMovieMotionFrameTarget = via === undefined
      ? { type: "root", entity: prop } : { type: "site", entity: prop, site: via };
    const entry: IAutoMovieMotionHumanPhasesAimed = {
      type: "aimed", reach: { type: "frames", from: held, to: stops[0]?.at ?? at }, target: 0,
    };
    return action("putDown", {
      phases: [
        { name: "carry", length: timedReach(carry, entry), event: false },
        ...stops.map(({ name, at: from, event }, index): IAutoMovieMotionHumanPhases.IPhase => ({
          name, event,
          length: timedReach(stopTimings[index], {
            type: "aimed", reach: { type: "frames", from, to: stops[index + 1]?.at ?? at }, target: 0,
          }),
        })),
        { name: "placed", length: placed ?? releaseSeconds ?? { type: "default", key: "grip.open" }, fixed: true },
        { name: "release", length: timedReach(release, entry) },
      ],
    }, [{
      type: "custodyPlace",
      props: { ...placement, start: "start", time: "placed", end: "end" },
    }], { family: "putDown", decisive: "placed", interrupts: putDownCuts() });
  }

  /** Carry the lip above the receiving mouth and tilt it there through the flow interval. */
  export function pour(props: IAutoMovieMotionHumanPour.IParams & { hand: AutoMovieHumanSide }): IPlay {
    const { source, target, hand: side, tilt, gap, timing } = props;
    const mouth: IAutoMovieMotionFrameTargetSite = { type: "site", entity: target, site: "mouth" };
    const above: IAutoMovieMotionFrameTarget = {
      type: "proportional", of: { type: "site", entity: source, site: "lip" },
      axes: "heading", x: { from: mouth }, y: { from: mouth, metres: gap }, z: { from: mouth },
    };
    const upright: IAutoMovieMotionHumanEffectorGoal = {
      effector: { type: "held", prop: source, site: "lip" },
      target: above, align: "frame", freedom: { type: "fixed" }, track: "frozen",
    };
    return action("pour", { phases: [
      { name: "approachStart", length: timing.approach },
      { name: "tipStart", length: timing.tip },
      { name: "flowStart", length: timing.flow },
      { name: "flowEnd", length: timing.right },
      { name: "retreatStart", length: timing.retreat },
    ] }, [
      {
        type: "reachArm",
        props: {
          side,
          stages: [
            { type: "goal", goal: upright, start: "tipStart" },
            {
              type: "goal", goal: { ...upright, target: { ...above, pitch: tilt } },
              start: "flowStart", end: "flowEnd",
            },
            { type: "goal", goal: upright, start: "retreatStart" },
          ],
          back: "end",
        },
      },
      { type: "custodyCarry", props: { prop: source, sides: [side], start: "start", end: "end" } },
    ], { decisive: "flowStart" });
  }

  /** Draw a held object from the carrier's seat to its opening. */
  export function drawFromCarrier(
    props: IAutoMovieMotionHumanDrawFromCarrier & {
      /** Seconds or steady pace for the withdrawal travel. Omit for compiler aimed timing. */
      duration?: ReachTiming;
    },
  ): IPlay {
    const { duration, ...withdraw } = props;
    const { from } = withdraw;
    const opening: IAutoMovieMotionFrameTargetSite = { type: "site", entity: from.prop, site: from.aperture };
    const aimed: IAutoMovieMotionHumanPhasesAimed = {
      type: "aimed", target: 0,
      reach: { type: "frames", from: { type: "site", entity: from.prop, site: from.point }, to: opening },
    };
    return action("drawFromCarrier", {
      phases: [{
        name: "draw", event: false,
        length: timedReach(duration, aimed),
      }],
      names: { end: "drawn" },
    }, [{
      type: "withdraw", props: { ...withdraw, start: "start", end: "end" },
    }], { decisive: "drawn" });
  }

  /** Bring one or both held sites to their marks together and hold them there. */
  export function bring({ hands, width, hold, approach }: Required<IBring> & {
    /** Seconds or steady pace to bring the held sites to their marks. Omit for compiler aimed timing. */
    approach?: ReachTiming;
  }): IPlay {
    const travel: IAutoMovieMotionHumanPhases.Length[] = [];
    const work: IAutoMovieMotionHumanOperand[] = [];
    for (const side of ["left", "right"] as const) {
      const hand = hands[side];
      if (hand === undefined) continue;
      const { prop, site, target, align } = hand;
      const effector: IAutoMovieMotionHumanEffectorHeld = { type: "held", prop, site };
      const aimed: IAutoMovieMotionHumanPhasesAimed = {
        type: "aimed", target: width,
        reach: { type: "effector", limb: side === "left" ? "leftArm" : "rightArm", side, target, effector },
      };
      travel.push(timedReach(approach, aimed));
      work.push({
        type: "reachArm",
        props: {
          side, stages: [{ type: "goal", goal: { effector, target, align: align ?? "frame" }, start: "brought" }],
        },
      }, { type: "custodyCarry", props: { prop, sides: [side], start: "start", end: "end" } });
    }
    return action("bring", { phases: [
      { name: "bring", length: typeof approach === "number" ? approach : { type: "longest", of: travel }, event: false },
      { name: "brought", length: hold, fixed: true },
    ] }, work, { decisive: "brought" });
  }

  /** Time the approach through the first sounding contact of the same score. */
  export function play(
    props: IAutoMovieMotionHumanPlay & { duration: number },
  ): IPlay {
    const { duration, pedal, support, ...passage } = props;
    const voice = AutoMovieMotionHumanHand.voice({ ...passage, start: "start", time: "play", end: "end" });
    const work: IAutoMovieMotionHumanOperand[] = [];
    if (support !== undefined)
      work.push({
        type: "contact",
        props: {
          part: support.type === "lap" ? (support.side === "left" ? "leftUpperLeg" : "rightUpperLeg") : "chest",
          kind: "bear",
          support: support.type === "lap"
            ? { kind: "prop", subject: passage.instrument.prop, point: support.site }
            : { kind: "prop", subject: support.strap, point: support.shoulder },
          start: "start", end: "end",
        },
      });
    if (pedal !== undefined) work.push(AutoMovieMotionHumanFoot.pedal(pedal));
    return {
      name: "play",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [
          { type: "input", name: "score", operation: "voice", over: ["base"] },
          { type: "inputs", name: "accompaniment", over: ["base"] },
        ],
        policy: { decisive: "play" },
      },
      binding: {
        operands: { score: voice },
        groups: { accompaniment: work },
        timing: {
          phases: [
            {
              name: "approach", fixed: true, event: false,
              length: { type: "operation", operation: { type: "input", name: "score" }, end: "press1" },
            },
            {
              name: "play", fixed: true,
              length: { type: "operation", operation: { type: "input", name: "score" }, start: "press1" },
            },
            { name: "recover", length: { type: "at", time: duration }, event: false, fixed: true },
          ],
        },
      },
    };
  }

  /** Pluck open strings by their named pitches. */
  export function harp({ prop, ...props }: IHarp & { duration: number }): IPlay {
    return play({ ...props, instrument: { type: "strings", prefix: "string", prop } });
  }

  export interface IBring {
    /** Each bringing hand's held prop, its site and the frame it goes to. */
    hands: Partial<Record<AutoMovieHumanSide, IBringHand>>;
    /** The targets' width for the aimed movement, metres; 0 (a point) when absent. */
    width?: number;
    /**
     * Seconds the sites stay on their frames, at least 0; 0 when absent.
     *
     * @minimum 0
     */
    hold?: number;
  }

  /** One hand's held site and the frame it is brought to. */
  export interface IBringHand {
    /** The prop the hand holds at entry. */
    prop: string;
    /** The prop's site brought to the target, such as a pen's tip. */
    site: string;
    /** The frame the site's frame meets. */
    target: IAutoMovieMotionFrameTarget;
    /** How the site's frame meets the target's; `frame` (coincide) when absent. */
    align?: IAutoMovieMotionGoal<IAutoMovieMotionHumanEffectorHeld>["align"];
  }

  /** An open-string passage on a staged harp. */
  export interface IHarp extends Omit<
    IAutoMovieMotionHumanPlay,
    "instrument" | "pedal"
  > {
    /** Independently supported harp with `string<MIDI number>` sites. */
    prop: string;
  }
}
