import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanDrawFromCarrier,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanInstrumentPassage,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartCustodyPlace,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesAimed,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPour,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieMotionHumanReachTiming,
} from "@automovie/interface";

import { reachLength } from "../../../internal/play/reachLength";
import { AutoMovieMotionHumanContact } from "../../../primitives/human/authoring/contact/AutoMovieMotionHumanContact";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanFoot } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/** One-hand acquisition, placement and use of named prop sites. */
export namespace AutoMovieMotionHumanHandling {
  /**
   * Any action may take over before the hand has closed, and again with the prop in the hand
   * once it has cleared its support. A prop that stays with its carrier need not clear it.
   */
  export function pickUpCuts(
    carrier = false,
  ): IAutoMovieMotionHumanPreparedCuts {
    return {
      any: [
        {
          window: { start: 0, end: "gripClosed" },
          kind: "inertialize",
          entry: 0,
        },
        {
          window: { start: carrier ? "gripClosed" : "lifted", end: 1 },
          kind: "inertialize",
          entry: 0,
          keep: ["grip"],
        },
      ],
    };
  }

  /** Any action may take over once the hand has let go. */
  export function putDownCuts(): IAutoMovieMotionHumanPreparedCuts {
    return {
      any: [
        { window: { start: "release", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    };
  }

  export type IPickUp = IAutoMovieMotionHumanPickUp.IParams & {
    hand: AutoMovieHumanSide;
    lift: number;
    /**
     * Seconds or steady pace from entry until the hand meets the handle.
     * Omit for compiler aimed reach timing.
     */
    reach?: IAutoMovieMotionHumanReachTiming;
    /**
     * Seconds the closed grip loads before the lift or the next action. Omit
     * for no wait.
     *
     * @minimum 0
     */
    gripClosed?: number;
    /**
     * Seconds or steady pace to lift the prop clear by `lift`.
     * Omit for compiler aimed lift timing.
     */
    liftOff?: IAutoMovieMotionHumanReachTiming;
    /**
     * Seconds or steady pace to bring the lifted prop to the carry target.
     * Omit for compiler aimed reach timing.
     */
    lifted?: IAutoMovieMotionHumanReachTiming;
    /** Authored carry target frame reached at `upright`. Omit for compiler carry place. */
    carry?: IAutoMovieMotionFrameTarget;
  };

  /** Close at the handle, lift vertically and finish in the carrying posture. */
  export function pickUp(props: IPickUp): IAutoMovieMotionHumanPlay {
    return acquire(props, false);
  }

  /** Allow an extraction to follow the closure on a carrier. */
  export function takeFromCarrier(props: IPickUp): IAutoMovieMotionHumanPlay {
    return acquire(props, true);
  }

  export type IPutDown = IAutoMovieMotionHumanPutDown.IParams & {
    hand: AutoMovieHumanSide;
    /**
     * Seconds or steady pace to carry the held prop to the placement target.
     * Omit for compiler aimed timing.
     */
    carry?: IAutoMovieMotionHumanReachTiming;
    /**
     * Seconds or steady pace to withdraw the hand after releasing the prop.
     * Omit for compiler aimed timing.
     */
    release?: IAutoMovieMotionHumanReachTiming;
    /**
     * Straight last stretch into the destination, metres. At 0 the prop comes
     * straight from where it was held.
     *
     * @minimum 0
     */
    setback: number;
    /**
     * Straight first stretch of the hand back out after releasing, metres.
     *
     * @minimum 0
     */
    retreat: number;
    /**
     * Seconds from placement to fully open fingers.
     *
     * @minimum 0
     */
    releaseSeconds: number;
  };

  /** Rest on a world mark, wear on a bone or mount at a socket. */
  export function putDown(props: IPutDown): IAutoMovieMotionHumanPlay {
    const { prop, hand, setback, retreat } = props;
    if (props.on !== undefined) {
      const on: IAutoMovieMotionFrameTarget = {
        type: "link",
        link: props.on.bone,
      };
      return place(
        props,
        { type: "offset", of: on, transform: props.on.offset },
        {
          prop,
          side: hand,
          target: { type: "wear", on, offset: props.on.offset },
          setback,
          retreat,
        },
      );
    }
    if (props.onto !== undefined) {
      const { prop: entity, point: site, via } = props.onto;
      return place(
        props,
        { type: "site", entity, site },
        {
          prop,
          side: hand,
          target: { type: "mount", entity, site },
          ...(via === undefined ? {} : { via }),
          setback,
          retreat,
        },
      );
    }
    const mark: IAutoMovieMotionFrameTarget = {
      type: "world",
      transform: {
        position: props.to,
        rotation: props.rotation ?? { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const on: IAutoMovieMotionFrameTarget = props.yaw === undefined || props.rotation !== undefined
      ? mark
      : { type: "proportional", of: mark, axes: "world", yaw: props.yaw };
    return place(props, on, {
      prop, side: hand, target: { type: "rest", on },
      ...(props.rotation !== undefined || props.yaw !== undefined ? {} : {
        freedom: { type: "slab", normal: { x: 0, y: 1, z: 0 }, of: mark },
      }),
      setback, retreat,
    });
  }

  /** Traverse the receiver's approach, opening and insertion sites in order. */
  export function putDownAperture(
    props: IAutoMovieMotionHumanCustody.IPutDownAperture & {
      hand: AutoMovieHumanSide;
      carry?: IAutoMovieMotionHumanReachTiming;
      release?: IAutoMovieMotionHumanReachTiming;
      /**
       * Seconds from seating to fully open fingers.
       *
       * @minimum 0
       */
      releaseSeconds: number;
      /**
       * Measured withdrawal retreat distance after releasing, metres.
       *
       * @minimum 0
       */
      retreat: number;
      /** Seconds or steady pace for each stop segment after carry. Omit for compiler aimed timing. */
      stops?: readonly IAutoMovieMotionHumanReachTiming[];
    },
  ): IAutoMovieMotionHumanPlay {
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
    return place(
      props,
      on(point),
      {
        prop,
        side: hand,
        target: { type: "mount", entity: onto.prop, site: point },
        ...(via === undefined ? {} : { via }),
        stages: stops.map(({ name, at }) => ({
          type: "goal",
          start: name,
          goal: {
            effector: {
              type: "held",
              prop,
              ...(via === undefined ? {} : { site: via }),
            },
            target: at,
            align: "frame",
            freedom: { type: "fixed" },
          },
        })),
        setback: 0,
        retreat: props.retreat,
      },
      stops,
      props.stops,
    );
  }

  /**
   * Carry the lip above the receiving mouth and tilt it there through the flow interval.
   *
   * @todo Waits for liquid that passes from one vessel to the other. Then `sourceMl`,
   *   `targetMl`, `capacityMl` and `transferMl` decide the tilt at which it runs and the end
   *   of the flow, and an overflow is refused. Until then the four volumes move nothing.
   */
  export function pour(
    props: IAutoMovieMotionHumanPour.IParams & { hand: AutoMovieHumanSide },
  ): IAutoMovieMotionHumanPlay {
    const { source, target, hand: side, tilt, gap, timing } = props;
    const mouth: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: target,
      site: "mouth",
    };
    const above: IAutoMovieMotionFrameTarget = {
      type: "proportional",
      of: { type: "site", entity: source, site: "lip" },
      axes: "heading",
      x: { from: mouth },
      y: { from: mouth, metres: gap },
      z: { from: mouth },
    };
    const upright: IAutoMovieMotionHumanEffectorGoal = {
      effector: { type: "held", prop: source, site: "lip" },
      target: above,
      align: "frame",
      freedom: { type: "fixed" },
      track: "frozen",
    };
    return action(
      "pour",
      {
        phases: [
          { name: "approachStart", length: timing.approach },
          { name: "tipStart", length: timing.tip },
          { name: "flowStart", length: timing.flow },
          { name: "flowEnd", length: timing.right },
          { name: "retreatStart", length: timing.retreat },
        ],
      },
      [
        AutoMovieMotionHumanReach.arm({
          side,
          stages: [
            { type: "goal", goal: upright, start: "tipStart" },
            {
              type: "goal",
              goal: { ...upright, target: { ...above, pitch: tilt } },
              start: "flowStart",
              end: "flowEnd",
            },
            { type: "goal", goal: upright, start: "retreatStart" },
          ],
          back: "end",
        }),
        AutoMovieMotionHumanCustody.prepareCarry({
          prop: source,
          sides: [side],
          start: "start",
          end: "end",
        }),
      ],
      { decisive: "flowStart" },
    );
  }

  /** Draw a held object from the carrier's seat to its opening. */
  export function drawFromCarrier(
    props: IAutoMovieMotionHumanDrawFromCarrier & {
      /** Seconds or steady pace for the withdrawal travel. Omit for compiler aimed timing. */
      duration?: IAutoMovieMotionHumanReachTiming;
    },
  ): IAutoMovieMotionHumanPlay {
    const { duration, ...withdraw } = props;
    const { from } = withdraw;
    const opening: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: from.prop,
      site: from.aperture,
    };
    const aimed: IAutoMovieMotionHumanPhasesAimed = {
      type: "aimed",
      target: 0,
      reach: {
        type: "frames",
        from: { type: "site", entity: from.prop, site: from.point },
        to: opening,
      },
    };
    return action(
      "drawFromCarrier",
      {
        phases: [
          {
            name: "draw",
            event: false,
            length: reachLength(duration, aimed),
          },
        ],
        names: { end: "drawn" },
      },
      [
        AutoMovieMotionHumanCustody.withdraw({
          ...withdraw,
          start: "start",
          end: "end",
        }),
      ],
      { decisive: "drawn" },
    );
  }

  /** Bring one or both held sites to their marks together and hold them there. */
  export function bring({ hands, width, hold, approach }: Required<IBring> & {
    /** Seconds or steady pace to bring the held sites to their marks. Omit for compiler aimed timing. */
    approach?: IAutoMovieMotionHumanReachTiming;
  }): IAutoMovieMotionHumanPlay {
    const travel: IAutoMovieMotionHumanPhases.Length[] = [];
    const work: IAutoMovieMotionHumanOperand[] = [];
    for (const side of ["left", "right"] as const) {
      const hand = hands[side];
      if (hand === undefined) continue;
      const { prop, site, target, align } = hand;
      const effector: IAutoMovieMotionHumanEffectorHeld = {
        type: "held",
        prop,
        site,
      };
      const aimed: IAutoMovieMotionHumanPhasesAimed = {
        type: "aimed",
        target: width,
        reach: {
          type: "effector",
          limb: side === "left" ? "leftArm" : "rightArm",
          side,
          target,
          effector,
        },
      };
      travel.push(reachLength(approach, aimed));
      work.push(
        AutoMovieMotionHumanReach.arm({
          side,
          stages: [
            {
              type: "goal",
              goal: { effector, target, align: align ?? "frame" },
              start: "brought",
            },
          ],
        }),
        AutoMovieMotionHumanCustody.prepareCarry({
          prop,
          sides: [side],
          start: "start",
          end: "end",
        }),
      );
    }
    return action(
      "bring",
      {
        phases: [
          {
            name: "bring",
            length: typeof approach === "number"
              ? approach
              : { type: "longest", of: travel },
            event: false,
          },
          { name: "brought", length: hold, fixed: true },
        ],
      },
      work,
      { decisive: "brought" },
    );
  }

  /** Time the approach through the first sounding contact of the same score. */
  export function play(
    props: IAutoMovieMotionHumanInstrumentPassage & { duration: number },
  ): IAutoMovieMotionHumanPlay {
    const { duration, pedal, support, ...passage } = props;
    const voice = AutoMovieMotionHumanHand.voice({
      ...passage,
      start: "start",
      time: "play",
      end: "end",
    });
    const work: IAutoMovieMotionHumanOperand[] = [];
    if (support !== undefined)
      work.push(AutoMovieMotionHumanContact.hold<string>({
        part: support.type === "lap" ? (support.side === "left" ? "leftUpperLeg" : "rightUpperLeg") : "chest",
        kind: "bear",
        support: support.type === "lap"
          ? { kind: "prop", subject: passage.instrument.prop, point: support.site }
          : { kind: "prop", subject: support.strap, point: support.shoulder },
        start: "start", end: "end",
      }));
    if (pedal !== undefined) work.push(AutoMovieMotionHumanFoot.pedal(pedal));
    return {
      name: "play",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered(),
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
              name: "approach",
              fixed: true,
              event: false,
              length: {
                type: "operation",
                operation: { type: "input", name: "score" },
                end: "press1",
              },
            },
            {
              name: "play",
              fixed: true,
              length: {
                type: "operation",
                operation: { type: "input", name: "score" },
                start: "press1",
              },
            },
            {
              name: "recover",
              length: { type: "at", time: duration },
              event: false,
              fixed: true,
            },
          ],
        },
      },
    };
  }

  /** Pluck open strings by their named pitches. */
  export function harp(
    { prop, ...props }: IHarp & { duration: number },
  ): IAutoMovieMotionHumanPlay {
    return play({
      ...props,
      instrument: { type: "strings", prefix: "string", prop },
    });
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
    IAutoMovieMotionHumanInstrumentPassage,
    "instrument" | "pedal"
  > {
    /** Independently supported harp with `string<MIDI number>` sites. */
    prop: string;
  }

  function action(
    name: string,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    work: readonly IAutoMovieMotionHumanOperand[],
    policy: IAutoMovieMotionHumanPlay["law"]["policy"],
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered(),
        parts: [{ type: "inputs", name: "work", over: ["base"] }],
        policy,
      },
      binding: { timing, groups: { work } },
    };
  }

  function acquire(
    props: IPickUp,
    carrier: boolean,
  ): IAutoMovieMotionHumanPlay {
    const { prop, handle, hand: side, lift, along, use, carry, gripClosed = 0 } = props;
    const target: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: prop,
      site: handle,
    };
    const reach: IAutoMovieMotionHumanPhasesAimed = {
      type: "aimed",
      reach: {
        type: "effector",
        limb: side === "left" ? "leftArm" : "rightArm",
        side,
        target,
      },
      target: { type: "grip", target, side },
    };
    const liftAimed: IAutoMovieMotionHumanPhasesAimed = {
      type: "aimed",
      reach: lift,
      target: 0,
    };
    const clear: IAutoMovieMotionFrameTarget = {
      type: "offset",
      of: target,
      axes: "world",
      transform: {
        position: { x: 0, y: lift, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const carried: IAutoMovieMotionFrameTarget = carry ??
      { type: "place", name: "carry", side };
    // The lifted prop's own way from over its support, wherever the hand came from.
    const carryAimed: IAutoMovieMotionHumanPhasesAimed = {
      type: "aimed",
      reach: { type: "frames", from: clear, to: carried },
      target: 0,
    };
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      { name: "reach", length: reachLength(props.reach, reach), event: false },
    ];
    if (lift === 0)
      phases.push({ name: "gripClosed", length: gripClosed }, { name: "lifted", length: 0 });
    else
      phases.push(
        { name: "gripClosed", length: gripClosed, still: true },
        { name: "liftOff", length: reachLength(props.liftOff, liftAimed) },
        { name: "lifted", length: reachLength(props.lifted, carryAimed) },
        { name: "upright", length: 0 },
      );
    return action(carrier ? "takeFromCarrier" : "pickUp", { phases }, [AutoMovieMotionHumanGrip.on({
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
              target: carried,
            },
          },
        ],
      }),
    })], { family: "pickUp", decisive: "gripClosed", interrupts: pickUpCuts(carrier) });
  }

  interface IStop {
    name: string;
    at: IAutoMovieMotionFrameTarget;
    event: boolean;
  }

  function place(
    { carry, release, releaseSeconds }: Pick<IPutDown, "carry" | "release" | "releaseSeconds">,
    at: IAutoMovieMotionFrameTarget,
    placement: Omit<IAutoMovieMotionHumanPartCustodyPlace["props"], "start" | "time" | "end">,
    stops: readonly IStop[] = [],
    stopTimings: readonly IAutoMovieMotionHumanReachTiming[] = [],
  ): IAutoMovieMotionHumanPlay {
    const { prop, via } = placement;
    const held: IAutoMovieMotionFrameTarget = via === undefined
      ? { type: "root", entity: prop }
      : { type: "site", entity: prop, site: via };
    const entry: IAutoMovieMotionHumanPhasesAimed = {
      type: "aimed",
      reach: { type: "frames", from: held, to: stops[0]?.at ?? at },
      target: 0,
    };
    // The hand goes back to where it held the prop, past every stop.
    const back: IAutoMovieMotionHumanPhasesAimed = {
      type: "aimed",
      reach: { type: "frames", from: at, to: held },
      target: 0,
    };
    return action("putDown", {
      phases: [
        { name: "carry", length: reachLength(carry, entry), event: false },
        ...stops.map((
          { name, at: from, event },
          index,
        ): IAutoMovieMotionHumanPhases.IPhase => ({
          name, event,
          length: reachLength(stopTimings[index], {
            type: "aimed", reach: { type: "frames", from, to: stops[index + 1]?.at ?? at }, target: 0,
          }),
        })),
        { name: "placed", length: releaseSeconds, fixed: true },
        { name: "release", length: reachLength(release, back) },
      ],
    }, [AutoMovieMotionHumanCustody.place({ ...placement, start: "start", time: "placed", end: "end" })], { family: "putDown", decisive: "placed", interrupts: putDownCuts() });
  }
}
