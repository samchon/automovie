import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBikeTransfer,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRide,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase as Base } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Riding and gliding actions on authored carrier and runner motion. */
export namespace AutoMovieMotionHumanVehicleRiding {
  type Play = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;
  type Refusal = IAutoMovieResult.IFailure<null, IAutoMovieMotionError>;

  /** Two successive swings between a stopped bicycle and the ground. */
  export type IBikeTransfer = IAutoMovieMotionHumanBikeTransfer & {
    /** Saddle site. */
    seat: string;
    /** Pedal sites. */
    feet: Record<AutoMovieHumanSide, string>;
    /** Last foot off the floor or first foot back on it. */
    pivot: AutoMovieHumanSide;
    /**
     * Total transfer duration in local seconds.
     * @exclusiveMinimum 0
     */
    seconds: number;
    /**
     * Local seconds from entry to the foot exchange, strictly before the end.
     * @exclusiveMinimum 0
     */
    switchAt: number;
    /**
     * Sole lift above the higher endpoint in metres.
     * @exclusiveMinimum 0
     */
    lift: number;
  } & ( { mode: "mount"; stance?: never } |
    { mode: "dismount"; stance: IAutoMovieMotionHumanBikeTransfer.ILine } );

  /** Keep both grounded soles on the prescribed side of the race line. */
  export function bikeTransfer(props: IBikeTransfer): Play;
  export function bikeTransfer(props: IAutoMovieMotionHumanBikeTransfer): Refusal;
  export function bikeTransfer(props: IAutoMovieMotionHumanBikeTransfer | IBikeTransfer): Play | Refusal {
    if (!("seconds" in props))
      return unavailable("bikeTransfer", "line", props,
        "Testing the race line requires both pedal sites, a saddle, foot timing and sole lift.");
    const site = (name: string): IAutoMovieMotionFrameTargetSite =>
      ({ type: "site", entity: props.on, site: name });
    return carried("bikeTransfer", Base.ride<string>({
      posture: "seat", share: 0, site: site(props.seat),
      feet: { left: site(props.feet.left), right: site(props.feet.right) },
      transfer: { mode: props.mode, line: props.line, pivot: props.pivot, lift: props.lift,
        switchAt: "switch", ...(props.mode === "dismount" && { stance: props.stance }) },
    }), [
      { name: "transfer", length: props.switchAt, fixed: true },
      { name: "switch", length: props.seconds - props.switchAt, fixed: true },
    ], "switch");
  }

  export interface IRollerSkate extends Omit<
    IAutoMovieMotionHumanBase.IGlideTravel,
    "start" | "end" | "strokes"
  > {
    /**
     * Positive seconds for the left push and return.
     *
     * @exclusiveMinimum 0
     */
    leftPush: number;

    /**
     * Positive seconds for the right push and return.
     *
     * @exclusiveMinimum 0
     */
    rightPush: number;

    /**
     * Positive seconds to coast after the two pushes.
     *
     * @exclusiveMinimum 0
     */
    coast: number;

    /** Knee flexion in degrees, or the glide command's stance when absent. */
    crouch?: number;
  }

  /** The supported feet, live pull, and two hand contacts for a water glide. */
  export interface IWaterGlide {
    /**
     * Positive seconds of glide after the hands reach the control.
     *
     * @exclusiveMinimum 0
     */
    duration: number;

    /**
     * Positive seconds to reach the boom, bar or handle.
     *
     * @exclusiveMinimum 0
     */
    approach: number;

    /** The deck or ski sites that bear the two feet. */
    feet: IAutoMovieMotionHumanBase.IFeet;

    /** A distinct material grip site for each hand on the control. */
    grips: IAutoMovieMotionHumanBase.IFeet;

    /**
     * The sail, kite or boat load already borne by the equipment at entry.
     * The deck stance responds to it over the entire glide, including approach.
     */
    pull: IAutoMovieMotionHumanBase.IGlidePull;

    /** Knee flexion in degrees, or the glide command's stance when absent. */
    crouch?: number;
  }

  /** A seated entry on a moving carrier. */
  export interface ISeatRide extends Pick<
    IAutoMovieMotionHumanBase.IRide,
    "site" | "share" | "attitude"
  > {
    /**
     * Positive seconds carried after any grip approach.
     *
     * @exclusiveMinimum 0
     */
    duration: number;
  }

  /** A seated unicyclist carried by a saddle and two moving pedal sites. */
  export interface IUnicycle extends ISeatRide {
    /** The pedal sites, following the authored crank on its wheel. */
    pedals: IAutoMovieMotionHumanBase.IFeet;
  }

  /** A one-handed ride on a mechanical bull. */
  export interface IMechanicalBull extends ISeatRide {
    /**
     * Positive seconds to reach the handle.
     *
     * @exclusiveMinimum 0
     */
    approach: number;

    /** The bull's handle. */
    handle: IAutoMovieMotionFrameTargetSite;

    /** The hand on the handle. The other remains free. */
    hand: AutoMovieHumanSide;
  }

  /** A seated rider with feet on rests and both hands on the bars. */
  export interface IHandlebarRide extends Omit<
    ISeatRide,
    "share" | "attitude"
  > {
    /**
     * Positive seconds to reach the bar grips.
     *
     * @exclusiveMinimum 0
     */
    approach: number;

    /** The two peg sites fixed to the motorcycle seat's prop, or live scooter rests. */
    feet: IAutoMovieMotionHumanBase.IFeet;

    /** The separate live left and right bar grips. */
    grips: IAutoMovieMotionHumanBase.IFeet;
  }

  /** Alternate pushes on the two runners before coasting along the route. */
  export function rollerSkate({ leftPush, rightPush, coast, crouch, ...route }: IRollerSkate): Play {
    return carried("rollerSkate", Base.glide({
      on: {
        type: "runner", ...route, start: "start", end: "end",
        strokes: [
          { side: "left", start: "leftPush", end: "rightPush" },
          { side: "right", start: "rightPush", end: "coast" },
        ],
      },
      ...(crouch === undefined ? {} : { crouch }),
    }), [
      { name: "leftPush", length: leftPush, fixed: true },
      { name: "rightPush", length: rightPush, fixed: true },
      { name: "coast", length: coast, fixed: true },
    ], "leftPush");
  }

  /** Follow the saddle while the balls of the feet follow their own crank sites. */
  export function unicycle({ duration, pedals, ...seat }: IUnicycle): Play {
    return carried("unicycle", Base.ride({ ...seat, posture: "seat" }),
      [{ name: "pedal", length: duration, fixed: true }], "pedal",
      (["left", "right"] as const).map((side) => ({
        type: "footPlant", props: {
          side, target: pedals[side], point: "ball", start: "start", end: "end", track: "live", fall: 0,
        },
      })));
  }

  /** Hold the sail boom on a loaded deck. */
  export function windsurf(props: IWaterGlide): Play {
    return water("windsurf", "boomHeld", props);
  }

  /** Reach the kite bar while the board carries both feet. */
  export function kitesurf(props: IWaterGlide): Play {
    return water("kitesurf", "barHeld", props);
  }

  /** Take both tow grips while keeping each foot on its own ski. */
  export function waterSki(props: IWaterGlide): Play {
    return water("waterSki", "towHeld", props);
  }

  function water(name: string, cue: string, p: IWaterGlide): Play {
    return carried(name, Base.glide({
      on: { type: "deck", feet: p.feet, pull: p.pull },
      ...(p.crouch === undefined ? {} : { crouch: p.crouch }),
    }), approach(p, cue), cue, grips(p.grips, cue));
  }

  /** Ride astride the named support on the elephant. */
  export function rideElephant({ duration, ...seat }: ISeatRide): Play {
    return carried("rideElephant", Base.ride({ ...seat, posture: "astride" }),
      [{ name: "riding", length: duration, fixed: true }], "riding");
  }

  /** Keep one hand on the moving handle and leave the other free. */
  export function rideMechanicalBull(p: IMechanicalBull): Play {
    const { duration, approach: reach, hand, handle, ...seat } = p;
    return carried("rideMechanicalBull", Base.ride({ ...seat, posture: "astride" }),
      approach({ duration, approach: reach }, "handleHeld"), "handleHeld",
      [{ type: "gripOn", props: { target: handle, side: hand, time: "handleHeld", take: false } }]);
  }

  /** Seated transfer from the floor to a stopped motorcycle's footrests. */
  export interface IMountSeated {
    /** Stopped carrier and its load-bearing saddle. */
    on: string;
    seat: string;
    /** Footrest and inner-thigh contact sites on each side. */
    feet: Record<AutoMovieHumanSide, string>;
    flanks: Record<AutoMovieHumanSide, string>;
    /** Seconds on the ground before both soles leave, zero for immediate departure. */
    leave: number;
    /** Positive seconds in transit and then in supported contact before riding. */
    transfer: number;
    dwell: number;
    /** Sole clearance in metres during the transfer. */
    lift: number;
  }

  /** Keep the pelvis seated while both soles leave the ground and settle on their pegs. */
  export function mountSeated(p: IMountSeated): Play {
    const site = (name: string): IAutoMovieMotionFrameTargetSite =>
      ({ type: "site", entity: p.on, site: name });
    const leave = p.leave === 0 ? "start" : "leave";
    const legs = (side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.ISupportContact<string>[] => [
      { effector: { type: "foot", side, point: "sole" }, end: leave, lift: p.lift },
      { effector: { type: "foot", side, point: "sole" }, target: site(p.feet[side]), start: "land" },
      {
        effector: { type: "region", region: side === "left" ? "thighInnerLeft" : "thighInnerRight" },
        target: site(p.flanks[side]), start: "land",
      },
    ];
    return {
      name: "mountSeated",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "mount", operation: "support" },
        parts: [], policy: { decisive: "land" },
      },
      binding: {
        timing: { phases: [
          ...(leave === "start" ? [] : [{ name: "grounded", length: p.leave, fixed: true }]),
          { name: "leave", length: p.transfer, fixed: true },
          { name: "land", length: p.dwell, fixed: true },
        ] },
        operands: { mount: Base.support<string>({
          balance: "free", ends: "seated",
          contacts: [
            { effector: { type: "pelvis", point: "seat" }, target: site(p.seat) },
            ...legs("left"), ...legs("right"),
          ],
        }) },
      },
    };
  }

  /** Follow the carrier's own lean astride rigid pegs. */
  export function rideMotorcycle(p: IHandlebarRide): Play {
    return bars("rideMotorcycle", "astride", p);
  }

  /** The seated rider follows the scooter's lean on its two floorboard sites. */
  export function rideScooter(p: IHandlebarRide): Play {
    return bars("rideScooter", "seat", p);
  }

  function bars(name: string, posture: "seat" | "astride", p: IHandlebarRide): Play {
    return carried(name, Base.ride({ site: p.site, posture, feet: p.feet, share: 0, attitude: 0 }),
      approach(p, "barHeld"), "barHeld", grips(p.grips, "barHeld"));
  }

  type GripSites = Partial<IAutoMovieMotionHumanBase.IFeet>;
  type Phase = IAutoMovieMotionHumanPhases.IPhase;

  function approach(p: { approach: number; duration: number }, cue: string): Phase[] {
    return [
      { name: "approach", length: p.approach, fixed: true },
      { name: cue, length: p.duration, fixed: true },
    ];
  }

  function grips(sites: GripSites, time: string): IAutoMovieMotionHumanOperand<string>[] {
    const parts: IAutoMovieMotionHumanOperand<string>[] = [];
    for (const side of ["left", "right"] as const) {
      const target = sites[side];
      if (target !== undefined)
        parts.push({ type: "gripOn", props: { target, side, time, take: false } });
    }
    return parts;
  }

  /** A ride whose grip approach is included in the total duration. */
  export type ISeated = Pick<IAutoMovieMotionHumanRide.IParams, "on" | "duration" | "seat"> & {
    posture: "seat" | "astride";
    share: number;
    feet?: Record<AutoMovieHumanSide, string>;
    rising?: never;
    equestrian?: never;
    placeFeet?: never;
  } & (
    | { hands: Partial<Record<AutoMovieHumanSide, string>>; approach: number }
    | { hands?: never; approach?: never }
  );

  /** Keep the rider on a root or seat and follow named grips and footrests. */
  export function rideSeated(p: ISeated): Play;
  export function rideSeated(p: IAutoMovieMotionHumanRide.IParams): Refusal;
  export function rideSeated(p: ISeated | IAutoMovieMotionHumanRide.IParams): Play | Refusal {
    if (p.rising !== undefined || p.equestrian !== undefined)
      return unavailable("rideSeated", p.rising === undefined ? "equestrian" : "rising", p,
        "A seat transform alone cannot express stride posting or jump posture cues.");
    if (!("posture" in p))
      return unavailable("rideSeated", "posture", p,
        "The ride needs an explicit posture, lean share, paired rests and timing for named grips.");
    const site = (id: string): IAutoMovieMotionFrameTargetSite => ({ type: "site", entity: p.on, site: id });
    const ride = Base.ride({
      site: p.seat === undefined ? { type: "root", entity: p.on } : site(p.seat),
      share: p.share, posture: p.posture,
      ...(p.feet === undefined ? {} : { feet: { left: site(p.feet.left), right: site(p.feet.right) } }),
    });
    if (p.hands === undefined)
      return carried("rideSeated", ride, [{ name: "riding", length: p.duration, fixed: true }], "riding");
    const targets: GripSites = {
      ...(p.hands.left === undefined ? {} : { left: site(p.hands.left) }),
      ...(p.hands.right === undefined ? {} : { right: site(p.hands.right) }),
    };
    return carried("rideSeated", ride, [
      { name: "riding", length: p.approach, fixed: true },
      { name: "gripsHeld", length: p.duration - p.approach, fixed: true },
    ], "riding", grips(targets, "gripsHeld"));
  }

  function carried(
    name: string,
    base: ReturnType<typeof Base.ride> | ReturnType<typeof Base.glide>,
    phases: readonly Phase[],
    decisive: string,
    parts: readonly IAutoMovieMotionHumanOperand<string>[] = [],
  ): Play {
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "carrier", operation: base.type },
        parts: parts.length ? [{ type: "inputs", name: "contacts", over: ["base"] }] : [],
        policy: { decisive, yields: ["head", "leftArm", "rightArm", "leftHand", "rightHand", "trunkTurn"] },
      },
      binding: {
        timing: { phases }, operands: { carrier: base },
        ...(parts.length ? { groups: { contacts: parts } } : {}),
      },
    };
  }

  function unavailable(act: string, axis: string, value: unknown, reason: string): Refusal {
    return {
      success: false, value: null,
      errors: [{
        domain: "motion", severity: "error", kind: "service", performer: "", instance: 0,
        act, axis, path: act + "." + axis, value, feasible: null, reason,
        expected: "A supported carrier contact and motion declaration",
        fix: "Keep the requested carrier and supply the missing motion law or authored inputs.",
      }],
    };
  }
}
