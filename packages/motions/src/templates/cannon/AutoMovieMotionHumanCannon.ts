import type {
  AutoMovieHumanSide,
  IAutoMovieChain,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionManner,
  IAutoMovieQuaternion,
  IAutoMovieResult,
} from "@automovie/interface";

import { CANNON_FRICTION_PRIMER_WIRE_TRAVEL } from "../../internal/cannon-drill/CANNON_FRICTION_PRIMER_WIRE_TRAVEL";
import { CANNON_VENT_DEPTH } from "../../internal/cannon-drill/CANNON_VENT_DEPTH";
import { cannonCrewMutualRecord } from "../../internal/cannon-drill/cannonCrewMutualRecord";
import { prepareCannonDrillChain } from "../../internal/cannon-drill/prepareCannonDrillChain";
import { AutoMovieMotionHumanAffordance } from "../../primitives/affordance/AutoMovieMotionHumanAffordance";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanHandling } from "../interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanTouch } from "../interaction/touch/AutoMovieMotionHumanTouch";

/**
 * The duties of a field gun's crew and the drill that interlocks them.
 *
 * The crew works the `muzzle`, `vent`, `screw`, `handspike` and `lanyard` of the
 * 6-pdr M1841 (1861 and 1862 Ordnance Manuals; Gibbon 1860).
 */
export namespace AutoMovieMotionHumanCannon {
  /** Shared bore-insertion parameters for sponging and ramming. */
  export interface IBoreInsert {
    /** The field gun prop subject, declaring `muzzle`. */
    gun: string;

    /** The held sponge-rammer prop subject (`AutoMovieArchetypeStageSpongeRammer`). */
    rammer: string;

    /** Socket affordance id on the gun; `"muzzle"` when absent. */
    socket?: string;

    /** Working end affordance id on the rammer (`"sponge"` or `"rammer"` by default). */
    tip?: string;

    /**
     * Bore insertion depth in metres, positive; reads the socket's declared
     * `depth` (57.5 in on the 6-pdr Model 1839-1844, 1862 Ordnance Manual p. 19)
     * when absent.
     *
     * @exclusiveMinimum 0
     */
    depth?: number;

    /** Carrying hand holding the staff; dominant/right hand when absent. */
    hand?: AutoMovieHumanSide;

    /** Optional timing manner. */
    manner?: IAutoMovieMotionManner;

    /** Optional balance shift window. */
    balance?: IAutoMovieMotionHumanBalance;
  }

  /** Parameters for {@link sponge}. */
  export type ISponge = IBoreInsert;

  /** Parameters for {@link ram}. */
  export type IRam = IBoreInsert;

  /** Parameters for {@link load}: placing a held charge or shot into the muzzle. */
  export interface ILoad {
    /** The field gun prop subject, declaring `muzzle`. */
    gun: string;

    /** The held cartridge or round-shot prop subject. */
    charge: string;

    /** Socket affordance id on the gun; `"muzzle"` when absent. */
    socket?: string;

    /** Optional affordance id on the charge mated to the muzzle socket. */
    via?: string;

    /** Holding hand; dominant hand when absent. */
    hand?: AutoMovieHumanSide;

    /** Optional world heading in degrees for socket fit. */
    yaw?: number;

    /** Optional resting rotation for socket fit. */
    rotation?: IAutoMovieQuaternion;
  }

  /** Prick the cartridge through the vent with a held priming wire. */
  export interface IPrimePrick {
    /** Discriminant for pricking the cartridge through the vent. */
    kind: "prick";

    /** The field gun prop subject, declaring `vent`. */
    gun: string;

    /** The held priming-wire prop subject (`AutoMovieArchetypeStagePrimingWire`). */
    wire: string;

    /** Vent socket affordance id on the gun; `"vent"` when absent. */
    socket?: string;

    /** Working point affordance id on the priming wire; `"face"` when absent. */
    tip?: string;

    /**
     * Insertion depth along the vent in metres, positive; defaults to the
     * 6-pdr Model 1839-1844 breech wall depth along the 80-degree vent
     * (`((10.3 - 3.67) / 2 in) / sin(80 deg)`, 1862 Ordnance Manual p. 19).
     *
     * @exclusiveMinimum 0
     */
    depth?: number;

    /** Holding hand; right hand when absent. */
    hand?: AutoMovieHumanSide;

    /** Optional timing manner. */
    manner?: IAutoMovieMotionManner;

    /** Optional balance shift window. */
    balance?: IAutoMovieMotionHumanBalance;
  }

  /** Seat a held friction primer into the gun's vent socket. */
  export interface IPrimeSeat {
    /** Discriminant for seating a friction primer in the vent. */
    kind: "seat";

    /** The field gun prop subject, declaring `vent`. */
    gun: string;

    /** The held friction-primer prop subject. */
    primer: string;

    /** Vent socket affordance id on the gun; `"vent"` when absent. */
    socket?: string;

    /** Optional affordance id on the primer mated to the vent socket. */
    via?: string;

    /** Holding hand; dominant hand when absent. */
    hand?: AutoMovieHumanSide;

    /** Optional world heading in degrees for socket fit. */
    yaw?: number;

    /** Optional resting rotation for socket fit. */
    rotation?: IAutoMovieQuaternion;
  }

  /** Cover and thumb the vent while the bore is sponged and rammed. */
  export interface IPrimeCover {
    /** Discriminant for covering the vent with the fingertips. */
    kind: "cover";

    /** The field gun prop subject, declaring `vent`. */
    gun: string;

    /** Vent socket affordance id on the gun; `"vent"` when absent. */
    socket?: string;

    /**
     * Seconds the vent stays covered, nonnegative; defaults to the touch
     * law's hold dwell when absent.
     *
     * @minimum 0
     */
    hold?: number;

    /** Covering hand; least-strained hand when absent. */
    hand?: AutoMovieHumanSide;

    /** Optional timing manner. */
    manner?: IAutoMovieMotionManner;

    /** Optional balance shift window. */
    balance?: IAutoMovieMotionHumanBalance;
  }

  /** Parameters for {@link prime}. */
  export type IPrime = IPrimePrick | IPrimeSeat | IPrimeCover;

  /** Elevate or depress the tube by turning the elevating screw. */
  export interface IPointElevate {
    /** Discriminant for elevating the tube via the elevating screw. */
    kind: "elevate";

    /** The field gun prop subject, declaring `screw`. */
    gun: string;

    /** Nonzero elevating screw rotation in degrees (pitch 0.1 in/rev, Mordecai 1849 p. 73). */
    turn: number;

    /** Screw knob affordance id on the gun; `"screw"` when absent. */
    socket?: string;

    /** Operating hand; right hand when absent. */
    hand?: AutoMovieHumanSide;

    /** Optional timing manner. */
    manner?: IAutoMovieMotionManner;

    /** Optional balance shift window. */
    balance?: IAutoMovieMotionHumanBalance;
  }

  /** Grip and hold the trail handspike to traverse the piece. */
  export interface IPointTraverse {
    /** Discriminant for gripping the trail handspike to traverse. */
    kind: "traverse";

    /** The field gun prop subject, declaring `handspike`. */
    gun: string;

    /** Handspike affordance id on the gun; `"handspike"` when absent. */
    socket?: string;

    /**
     * Seconds the handspike grip is held, nonnegative; defaults to the touch
     * law's hold dwell when absent.
     *
     * @minimum 0
     */
    hold?: number;

    /** Operating hand; least-strained hand when absent. */
    hand?: AutoMovieHumanSide;

    /** Optional timing manner. */
    manner?: IAutoMovieMotionManner;

    /** Optional balance shift window. */
    balance?: IAutoMovieMotionHumanBalance;
  }

  /** Parameters for {@link point}. */
  export type IPoint = IPointElevate | IPointTraverse;

  /** Parameters for {@link pullLanyard}: firing the piece by drawing the lanyard toggle. */
  export interface IPullLanyard {
    /** The field gun prop subject, declaring the `lanyard` slider. */
    gun: string;

    /** Lanyard slider affordance id on the gun; `"lanyard"` when absent. */
    socket?: string;

    /**
     * Lanyard pull travel in metres, positive; defaults to the 3.4 in friction
     * primer wire length (0.08636 m, 1861 Ordnance Manual p. 298).
     *
     * @exclusiveMinimum 0
     */
    travel?: number;

    /** Pulling hand; right hand when absent. */
    hand?: AutoMovieHumanSide;

    /** Optional timing manner. */
    manner?: IAutoMovieMotionManner;

    /** Optional balance shift window. */
    balance?: IAutoMovieMotionHumanBalance;
  }

  /** Five crew stations serving one field gun. */
  export type CrewRole = "n1" | "n2" | "n3" | "gunner" | "n4";

  /** Shared parameters for the {@link crew} mutual cast. */
  export interface ICrewParams {
    /** Field gun prop subject. */
    gun: string;

    /** Sponge-rammer prop subject held by `n1`. */
    rammer: string;

    /** Cartridge or round-shot prop subject held by `n2`. */
    charge: string;

    /** Priming-wire prop subject held by `n3`. */
    wire: string;

    /** Optional friction-primer prop subject when `primeKind === "seat"`. */
    primer?: string;

    /** Which bore duty `n1` performs in the mutual join; `"sponge"` when absent. */
    boreAct?: "sponge" | "ram";

    /** Optional override bore depth in metres. */
    boreDepth?: number;

    /** Which vent duty `n3` performs; `"prick"` when absent. */
    primeKind?: "prick" | "seat" | "cover";

    /** Optional override vent depth in metres. */
    ventDepth?: number;

    /** Optional vent cover hold in seconds. */
    coverHold?: number;

    /** Elevating screw turn in degrees for `gunner`; traverses via handspike when absent. */
    layTurn?: number;

    /** Optional trail handspike hold in seconds when `layTurn` is absent. */
    traverseHold?: number;

    /** Optional lanyard pull travel in metres. */
    lanyardTravel?: number;

    /** Optional per-role working hand overrides. */
    hands?: Partial<Record<CrewRole, AutoMovieHumanSide>>;
  }

  /** Crew chains passed to {@link composeDrill}. */
  export interface IDrillChains {
    /** No. 1, who sponges and rams the bore. */
    n1: AutoMovieMotionHumanChainCore;

    /** No. 2, who places the charge into the muzzle. */
    n2: AutoMovieMotionHumanChainCore;

    /** No. 3, who optionally covers and then pricks the vent. */
    n3: AutoMovieMotionHumanChainCore;

    /** Gunner, who points the piece by the elevating screw or handspike. */
    gunner: AutoMovieMotionHumanChainCore;

    /** No. 4, who pulls the lanyard to fire the piece. */
    n4: AutoMovieMotionHumanChainCore;
  }

  /** External firing command cue track for {@link composeDrill}. */
  export interface IDrillCommandCue {
    /** Cue track id carrying the gunner's firing command. */
    of: string;

    /** Cue event name triggering `pullLanyard`. */
    event: string;
  }

  /** Scene bindings for {@link composeDrill}. */
  export interface IDrillScene {
    /** Field gun prop subject. */
    gun: string;

    /** Sponge-rammer prop subject held by `n1`. */
    rammer: string;

    /** Cartridge or round-shot prop subject held by `n2`. */
    charge: string;

    /** Priming-wire prop subject held by `n3`. */
    wire: string;

    /** Optional charge socket id mated to the muzzle. */
    chargeVia?: string;

    /** Optional override rammer tip id (defaults to `"rammer"`). */
    ramTip?: string;

    /** Optional override bore insertion depth in metres. */
    boreDepth?: number;

    /** Optional override vent insertion depth in metres. */
    ventDepth?: number;

    /** Optional cover-vent dwell in seconds synced to `sponge` `ready`. */
    coverHold?: number;

    /** Elevating screw turn in degrees; uses trail handspike hold when absent. */
    layTurn?: number;

    /** Optional trail handspike hold in seconds when `layTurn` is absent. */
    traverseHold?: number;

    /** Optional override lanyard pull travel in metres. */
    lanyardTravel?: number;

    /** Optional external command cue triggering `pullLanyard`. */
    command?: IDrillCommandCue;

    /** Optional per-role working hand overrides. */
    hands?: Partial<Record<CrewRole, AutoMovieHumanSide>>;

    /** Optional shared manner applied to drill actions. */
    manner?: IAutoMovieMotionManner;
  }

  /** Inputs for {@link composeDrill}. */
  export interface IDrillComposition {
    /** Each crew station's prefix chain (all five subjects must be distinct). */
    chains: IDrillChains;

    /** Gun, implements and cue configuration. */
    scene: IDrillScene;

    /** Anchor prefix for the six drill beats; `"cannon-"` when absent. */
    anchorPrefix?: string;
  }

  /**
   * Sponge a field gun's bore: slide the held staff's `sponge` head down the
   * `muzzle` and withdraw it. The staff stays in the hand.
   *
   * Events: `ready`, `strokeStart`, `stroke`, `strokeEnd` (decisive) and `relax`.
   *
   * @param context The standing performer with the sponge-rammer in hand.
   * @returns The prepared action, or findings on the staff, gun or reach.
   */
  export function sponge(
    context: IAutoMovieMotionHumanActionContext<ISponge>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return bore(context, "sponge");
  }

  /**
   * Load a field gun: set the held charge or round shot in the `muzzle` and let
   * it go.
   *
   * Events: `placed` (decisive) and `release`.
   *
   * @param context The standing performer with the charge in hand.
   * @returns The prepared action, or findings on the charge, gun or reach.
   */
  export function load(
    context: IAutoMovieMotionHumanActionContext<ILoad>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { gun, charge, socket, via, ...rest } = context.params;
    return AutoMovieMotionHumanHandling.putDown({
      ...context,
      params: {
        type: "socket",
        prop: charge,
        onto: {
          prop: gun,
          point: socket ?? "muzzle",
          ...(via === undefined ? {} : { via }),
        },
        ...rest,
      },
    });
  }

  /**
   * Ram the charge home: slide the held staff's `rammer` head down the `muzzle`
   * and withdraw it. The staff stays in the hand.
   *
   * Events: `ready`, `strokeStart`, `stroke`, `strokeEnd` (decisive) and `relax`.
   *
   * @param context The standing performer with the sponge-rammer in hand.
   * @returns The prepared action, or findings on the staff, gun or reach.
   */
  export function ram(
    context: IAutoMovieMotionHumanActionContext<IRam>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return bore(context, "rammer");
  }

  /**
   * Serve the vent: prick the cartridge through it with a held priming wire,
   * seat a friction primer in it, or cover it with the fingertips.
   *
   * Events: those of {@link sponge} for `prick`, of {@link load} for `seat`, and
   * of a held touch for `cover`.
   *
   * @param context The performer standing at the breech.
   * @returns The prepared action, or findings on the implement, vent or reach.
   */
  export function prime(
    context: IAutoMovieMotionHumanActionContext<IPrime>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { params } = context;
    const point: string = params.socket ?? "vent";
    if (params.kind === "prick") {
      const { kind: _kind, gun, wire, socket: _socket, tip, depth, ...rest } =
        params;
      return AutoMovieMotionHumanAffordance.operate({
        ...context,
        params: {
          kind: {
            kind: "insert",
            prop: wire,
            tip: tip ?? "face",
            into: { kind: "prop", subject: gun, point },
            depth: depth ?? CANNON_VENT_DEPTH,
            withdraw: true,
          },
          ...rest,
        },
      });
    }
    if (params.kind === "seat") {
      const { kind: _kind, primer, ...rest } = params;
      return load({
        ...context,
        params: { ...rest, charge: primer, socket: point },
      });
    }
    const { gun, socket: _socket, ...rest } = params;
    return AutoMovieMotionHumanTouch.touch({
      ...context,
      params: {
        ...rest,
        target: { kind: "prop", subject: gun, point },
        kind: "hold",
        effector: "fingertips",
      },
    });
  }

  /**
   * Point the field gun: turn the elevating `screw` to raise or lower the tube,
   * or hold the trail's `handspike` to traverse the piece.
   *
   * @param context The performer standing at the breech or the trail.
   * @returns The prepared action, or findings on the gun or reach.
   */
  export function point(
    context: IAutoMovieMotionHumanActionContext<IPoint>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { params } = context;
    if (params.kind === "elevate") {
      const { kind: _kind, gun, turn, socket, ...rest } = params;
      return AutoMovieMotionHumanAffordance.operate({
        ...context,
        params: {
          kind: {
            kind: "knob",
            at: { kind: "prop", subject: gun, point: socket ?? "screw" },
            turn,
          },
          ...rest,
        },
      });
    }
    const { gun, socket, ...rest } = params;
    return AutoMovieMotionHumanTouch.touch({
      ...context,
      params: {
        ...rest,
        target: { kind: "prop", subject: gun, point: socket ?? "handspike" },
        kind: "hold",
      },
    });
  }

  /**
   * Fire the field gun: take the `lanyard`'s toggle and draw it back.
   *
   * The piece fires at `strokeEnd`, where `AutoMovieMotionCannon.recoil` starts.
   *
   * Events: `ready`, `strokeStart`, `stroke`, `strokeEnd` (decisive) and `relax`.
   *
   * @param context The performer standing within reach of the toggle.
   * @returns The prepared action, or findings on the lanyard or reach.
   */
  export function pullLanyard(
    context: IAutoMovieMotionHumanActionContext<IPullLanyard>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { gun, socket, travel, ...rest } = context.params;
    return AutoMovieMotionHumanAffordance.operate({
      ...context,
      params: {
        kind: {
          kind: "slider",
          at: { kind: "prop", subject: gun, point: socket ?? "lanyard" },
          travel: travel ?? CANNON_FRICTION_PRIMER_WIRE_TRAVEL,
        },
        ...rest,
      },
    });
  }

  /**
   * The cast of five stations (`n1`, `n2`, `n3`, `gunner`, `n4`) at their duties,
   * for `AutoMovieMotionHumanChain.together`.
   */
  export function crew(): IAutoMovieMotionHumanMutual<ICrewParams, CrewRole> {
    return cannonCrewMutualRecord();
  }

  /**
   * Serve and fire the gun with five performers: sponge, load, ram, prime,
   * point and fire, each starting on a cue of the one before.
   *
   * The piece fires at `strokeEnd` of `${anchorPrefix}fire`.
   *
   * @param props The performers, the gun and implements, and any firing command.
   * @returns The crew's joined chain.
   * @throws {Error} When one performer takes two stations.
   */
  export function composeDrill(props: IDrillComposition): IAutoMovieChain {
    return prepareCannonDrillChain(props, {
      sponge,
      load,
      ram,
      prime,
      point,
      pullLanyard,
    });
  }

  /** Slide the held staff's head down the bore and draw it out again. */
  function bore(
    context: IAutoMovieMotionHumanActionContext<IBoreInsert>,
    head: "sponge" | "rammer",
  ): ReturnType<typeof AutoMovieMotionHumanAffordance.operate> {
    const { gun, rammer, socket, tip, depth, ...rest } = context.params;
    return AutoMovieMotionHumanAffordance.operate({
      ...context,
      params: {
        kind: {
          kind: "insert",
          prop: rammer,
          tip: tip ?? head,
          into: { kind: "prop", subject: gun, point: socket ?? "muzzle" },
          ...(depth === undefined ? {} : { depth }),
          withdraw: true,
        },
        ...rest,
      },
    });
  }
}
