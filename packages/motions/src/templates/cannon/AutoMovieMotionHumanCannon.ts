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

import { cannonCrewMutualRecord } from "../../internal/cannon-drill/cannonCrewMutualRecord";
import { prepareCannonDrillChain } from "../../internal/cannon-drill/prepareCannonDrillChain";
import { prepareCannonLanyardPull } from "../../internal/cannon-drill/prepareCannonLanyardPull";
import { prepareCannonLoad } from "../../internal/cannon-drill/prepareCannonLoad";
import { prepareCannonPoint } from "../../internal/cannon-drill/prepareCannonPoint";
import { prepareCannonPrime } from "../../internal/cannon-drill/prepareCannonPrime";
import { prepareCannonRam } from "../../internal/cannon-drill/prepareCannonRam";
import { prepareCannonSponge } from "../../internal/cannon-drill/prepareCannonSponge";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/**
 * Field-gun crew drill action templates (`sponge`, `load`, `ram`, `prime`,
 * `point`, `pullLanyard`) and their cued mutual composition.
 *
 * Each duty composes shipped human motion primitives against the 6-pdr M1841
 * field gun's affordances (`muzzle`, `vent`, `screw`, `handspike`, `lanyard`;
 * 1861/1862 Ordnance Manual; Gibbon 1860) and synchronises crew stations by
 * shared event cues without recursive partner re-solves.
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
   * Sponge a field gun's bore: insert the held sponge-rammer's `sponge` head
   * down the `muzzle` socket and withdraw it.
   *
   * Delegates to `AutoMovieMotionHumanAffordance.operate` in `insert` mode
   * (`withdraw: true`), automatically reading `muzzle`'s declared bore depth
   * (57.5 in, 1862 Ordnance Manual p. 19) and using long-staff regripping when
   * the depth exceeds one arm reach.
   *
   * Events: `ready`, `strokeStart`, `stroke`, `strokeEnd` (decisive) and `relax`.
   *
   * @param context Standing entry holding the sponge-rammer prop.
   * @returns The prepared sponging plan or parameter, custody or reach findings.
   * @mechanics delegated
   */
  export function sponge(
    context: IAutoMovieMotionHumanActionContext<ISponge>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareCannonSponge(context);
  }

  /**
   * Load a field gun: place the held charge or round shot into the `muzzle`
   * socket and release it.
   *
   * Delegates to `AutoMovieMotionHumanHandling.putDown` (`type: "socket"`),
   * transferring custody to the gun's `muzzle` socket at `placed` and opening
   * the hand by `release`.
   *
   * Events: `placed` (decisive) and `release`.
   *
   * @param context Standing entry holding the charge prop.
   * @returns The prepared loading plan or custody, socket or reach findings.
   * @mechanics delegated
   */
  export function load(
    context: IAutoMovieMotionHumanActionContext<ILoad>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareCannonLoad(context);
  }

  /**
   * Ram the charge home: insert the held sponge-rammer's `rammer` head down
   * the `muzzle` socket and withdraw it.
   *
   * Delegates to `AutoMovieMotionHumanAffordance.operate` in `insert` mode
   * (`withdraw: true`).
   *
   * Events: `ready`, `strokeStart`, `stroke`, `strokeEnd` (decisive) and `relax`.
   *
   * @param context Standing entry holding the sponge-rammer prop.
   * @returns The prepared ramming plan or parameter, custody or reach findings.
   * @mechanics delegated
   */
  export function ram(
    context: IAutoMovieMotionHumanActionContext<IRam>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareCannonRam(context);
  }

  /**
   * Serve the breech vent: prick the cartridge with a held priming wire
   * (`kind: "prick"`), seat a friction primer in the vent (`kind: "seat"`), or
   * cover the vent with the fingertips (`kind: "cover"`).
   *
   * Delegates to `AutoMovieMotionHumanAffordance.operate` (`prick`),
   * `AutoMovieMotionHumanHandling.putDown` (`seat`), or
   * `AutoMovieMotionHumanTouch.touch` (`cover`).
   *
   * @param context Standing entry at the breech with the selected priming mode.
   * @returns The prepared vent duty or parameter, custody, socket or reach findings.
   * @mechanics delegated
   */
  export function prime(
    context: IAutoMovieMotionHumanActionContext<IPrime>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareCannonPrime(context);
  }

  /**
   * Point the field gun: turn the elevating `screw` knob to lay elevation
   * (`kind: "elevate"`), or grip and hold the trail `handspike` to traverse
   * (`kind: "traverse"`).
   *
   * Delegates to `AutoMovieMotionHumanAffordance.operate` (`knob`, driving the
   * gun's coupled `elevation` and `screwRise`) or
   * `AutoMovieMotionHumanTouch.touch` (`hold`).
   *
   * @param context Standing entry at the breech or trail.
   * @returns The prepared pointing duty or parameter, affordance or reach findings.
   * @mechanics delegated
   */
  export function point(
    context: IAutoMovieMotionHumanActionContext<IPoint>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareCannonPoint(context);
  }

  /**
   * Fire the field gun: grip the `lanyard` slider toggle and draw it back by
   * the friction primer wire's travel (3.4 in = 0.08636 m, 1861 Ordnance
   * Manual p. 298).
   *
   * Delegates to `AutoMovieMotionHumanAffordance.operate` in `slider` mode.
   * `strokeEnd` is the ignition instant that cues `AutoMovieMotionCannon.recoil`
   * and `AutoMovieMotionCannon.shot`.
   *
   * Events: `ready`, `strokeStart`, `stroke`, `strokeEnd` (decisive) and `relax`.
   *
   * @param context Standing entry within reach of the lanyard toggle.
   * @returns The prepared lanyard pull or parameter, affordance or reach findings.
   * @mechanics delegated
   */
  export function pullLanyard(
    context: IAutoMovieMotionHumanActionContext<IPullLanyard>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareCannonLanyardPull(context);
  }

  /**
   * Mutual cast assigning the five field-gun crew stations (`n1`, `n2`, `n3`,
   * `gunner`, `n4`) to their drill templates for `AutoMovieMotionHumanChain.together`.
   *
   * @returns A fresh mutual record.
   */
  export function crew(): IAutoMovieMotionHumanMutual<ICrewParams, CrewRole> {
    return cannonCrewMutualRecord();
  }

  /**
   * Compose a complete interlocked field-gun drill (`sponge` -> `load` -> `ram`
   * -> `prime` -> `point` -> `pullLanyard`) synchronised by shared event cues.
   *
   * Each station's act starts from the resolved cue of the preceding station,
   * avoiding recursive partner re-solves. The firing instant is published on
   * `${anchorPrefix}fire`'s `strokeEnd` event.
   *
   * @param props Distinct crew chains, scene prop ids and optional cues.
   * @returns The joined parallel crew composition chain.
   * @throws {Error} When one performer subject is assigned to two crew stations.
   */
  export function composeDrill(props: IDrillComposition): IAutoMovieChain {
    return prepareCannonDrillChain(props);
  }
}
