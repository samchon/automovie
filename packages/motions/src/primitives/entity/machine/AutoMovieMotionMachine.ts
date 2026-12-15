import type {
  IAutoMovieConstraintError,
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionProfileJerkLimited,
  IAutoMovieMotionProfileMinimumJerk,
  IAutoMovieMotionProp,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { clock as clockImplementation } from "../../../internal/entity-interaction/machine-motion/clock";
import { moveLoad } from "../../../internal/entity-interaction/machine-motion/moveLoad";
import { stroke as strokeImplementation } from "../../../internal/entity-interaction/machine-motion/stroke";

/** Motor-driven actions on authored machine rigs. */
export namespace AutoMovieMotionMachine {
  /** A bounded motor stroke on a rig with authored follower couplings. */
  export interface IStroke<
    Link extends string,
  > extends Omit<IAutoMovieMotionProp.IArticulateProps<Link>, "tracks"> {
    /** Motor joint, in degrees for a hinge or metres for a slide. */
    motor: Link;

    /** Rest-to-rest travel and drive limits in the motor joint's units. */
    stroke: Omit<IAutoMovieMotionProfileJerkLimited, "type">;

    /** Publish the motor's start and stop as `depart` and `arrive`. */
    announce?: boolean;
  }

  /**
   * Move a drawbridge hinge, engine crank or straight-rail carriage between
   * stops. The placed rig supplies the hinge or slide axis and each follower's
   * coupling. Only the motor receives a track. A counterweight or Ferris
   * wheel gondola can follow by an opposing gear ratio. A piston uses the
   * rig's `crankSlider` coupling, as in MuJoCo `da8449a`,
   * `model/slider_crank/slider_crank.xml`.
   *
   * @param props Placed machine, motor link and jerk-limited stroke.
   * @returns The articulation plan or its joint admission failure.
   * @throws {Error} When the motion profile refuses the stroke.
   */
  export function stroke<Link extends string>(
    props: IStroke<Link>,
  ): IAutoMovieMotionProp.IArticulateResult<Link> {
    return strokeImplementation<Link>(props);
  }

  /** A ticking clock driven at its first gear. */
  export interface IClock<
    Link extends string,
  > extends Omit<IStroke<Link>, "stroke" | "announce"> {
    /** Successive rest-to-rest steps in degrees, in film-second order. */
    ticks: readonly [ITick, ...ITick[]];
  }

  /** One visible step of a clock's motor. */
  export type ITick = Omit<IAutoMovieMotionProfileMinimumJerk, "type">;

  /**
   * Step a clock's hands through their geared relation.
   *
   * Use a continuous motor gear and let the rig's ratio couplings turn the
   * hands. Each step begins at the previous step's final angle. The gears
   * hold between steps. `tick1`, `tick2`, and so on mark the settled steps.
   *
   * @param props The placed clock, its drive gear and the timed angular steps.
   * @returns The clock plan or the first articulation refusal.
   * @throws {Error} When a step's end does not follow its start.
   */
  export function clock<Link extends string>(
    props: IClock<Link>,
  ): IAutoMovieMotionProp.IArticulateResult<Link> {
    return clockImplementation<Link>(props);
  }

  /** A machine moving a separate payload between two resting contacts. */
  export interface IHandling<
    Machine extends string,
    Load extends string,
  > extends Omit<IAutoMovieMotionProp.IArticulateProps<Machine>, "tracks"> {
    /** The payload goes from this world placement to the release pose. */
    load: IAutoMovieEntity<Load>;

    /** The payload's world pose before it is taken. */
    loadPlacement: IAutoMovieRigidTransform;

    /** The gripper or hook link to which the payload is held. */
    holder: Machine;

    /** The film second the empty machine begins to move. */
    start: number;

    /** Movement up to grip or hook engagement, ending at rest. */
    approach: IHandlingPhase<Machine>;

    /** Loaded movements in order. The last one ends at release. */
    carry: readonly [IHandlingPhase<Machine>, ...IHandlingPhase<Machine>[]];

    /** Empty movement from release to the final pose. */
    retreat: IHandlingPhase<Machine>;
  }

  /** Concurrent rest-to-rest joint moves between two authored keys. */
  export interface IHandlingPhase<Link extends string> {
    /** The key's film second, later than the previous key. */
    end: number;

    /** The joints moved in the phase, with other joints holding. */
    moves: readonly [IJointMove<Link>, ...IJointMove<Link>[]];
  }

  /** A directly driven joint's two values in its native travel unit. */
  export interface IJointMove<Link extends string> {
    /** The hinge, continuous joint or slide to move. */
    link: Link;

    /** The joint's value when the phase begins. */
    from: number;

    /** The joint's value at the phase end. */
    to: number;
  }

  /** A placed machine and its independently staged load. */
  export interface IHandled<Machine extends string, Load extends string> {
    /** The machine's entity plan, with `grip` and `release` instants. */
    machine: IAutoMovieMotionEntityPlan<Machine>;

    /** The load's entity plan, held to the holder from `grip` to `release`. */
    load: IAutoMovieMotionEntityPlan<Load>;
  }

  /**
   * Pick up, carry and place a payload with a robot gripper or crane hook.
   *
   * Stage the holder against the load by the approach's end. Each group of
   * joint moves ends together at rest. The load keeps its grip-time offset
   * until release, then holds its release pose as the machine retracts. Supply
   * reachable joint keys, jaw motion, and clearance at the two supports.
   *
   * @param props The machine, holder, load and ordered phases.
   * @returns The machine and load plans or the first articulation refusal.
   * @throws {Error} For a phase of nonpositive duration, an inadmissible machine
   *   rig or a holder absent from that rig.
   */
  export function pickAndPlace<Machine extends string, Load extends string>(
    props: IHandling<Machine, Load>,
  ): IHandlingResult<Machine, Load> {
    return moveLoad(props);
  }

  /** The handling plans or the articulation and attachment constraints. */
  export type IHandlingResult<Machine extends string, Load extends string> =
    IAutoMovieResult<IHandled<Machine, Load>, IAutoMovieConstraintError | IAutoMovieMotionProp.IError>;
}
