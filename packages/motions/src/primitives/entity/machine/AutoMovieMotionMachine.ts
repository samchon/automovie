import type {
  IAutoMovieMotionLoad,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionProfileJerkLimited,
  IAutoMovieMotionProfileMinimumJerk,
  IAutoMovieMotionTravelTrack,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Motor-driven actions on authored machine rigs. */
export namespace AutoMovieMotionMachine {
  /** A bounded motor stroke on a rig with authored follower couplings. */
  export interface IStroke<Link extends string> extends IPlaced {
    /** Motor joint, in degrees for a hinge or metres for a slide. */
    motor: Link;

    /** Rest-to-rest travel and drive limits in the motor joint's units. */
    stroke: Omit<IAutoMovieMotionProfileJerkLimited, "type">;

    /** Publish the motor's start and stop as `depart` and `arrive`. */
    announce?: boolean;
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

  /** A machine moving a separate payload between two resting contacts. */
  export interface IHandling<Machine extends string> extends IPlaced {
    /** The payload goes from this world placement to the release pose. */
    load: IAutoMovieMotionLoad["model"];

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

  /**
   * Move a drawbridge hinge, engine crank or straight-rail carriage between
   * two stops. The rig's couplings carry the followers.
   */
  export function stroke<Link extends string>(
    props: IStroke<Link>,
  ): IAutoMovieMotionMovementEntity {
    return {
      type: "entity",
      model: props.model,
      course: { type: "placement", placement: props.placement },
      travels: [
        {
          type: "track",
          link: props.motor,
          profile: { ...props.stroke, type: "jerk-limited" },
          ...(props.announce === true ? { begin: "depart", finish: "arrive" } : {}),
        },
      ],
    };
  }

  /** Step a clock's hands through their geared relation, one `tick<k>` each. */
  export function clock<Link extends string>(
    props: IClock<Link>,
  ): IAutoMovieMotionMovementEntity {
    return {
      type: "entity",
      model: props.model,
      course: { type: "placement", placement: props.placement },
      travels: props.ticks.map(
        (tick: ITick, index: number): IAutoMovieMotionTravelTrack => ({
          type: "track",
          link: props.motor,
          profile: { ...tick, type: "minimum-jerk" },
          finish: `tick${index + 1}`,
        }),
      ),
    };
  }

  /**
   * Reach for a payload, carry it and set it down. The machine takes it at
   * `grip` and lets go at `release`.
   *
   * @todo Waits for a goal of any rig's effector on a target frame. Then each
   *   phase names where the holder goes, on the payload or on its place, and
   *   the joints' `from` and `to` go.
   */
  export function pickAndPlace<Machine extends string>(
    props: IHandling<Machine>,
  ): IAutoMovieMotionMovementEntity {
    const { model, placement, start, approach, carry, retreat } = props;
    const phases: readonly IHandlingPhase<Machine>[] = [
      approach,
      ...carry,
      retreat,
    ];
    return {
      type: "entity",
      model,
      course: { type: "placement", placement },
      travels: phases.flatMap(
        (
          { end, moves }: IHandlingPhase<Machine>,
          index: number,
        ): IAutoMovieMotionTravelTrack[] =>
          moves.map(
            (
              { link, from, to }: IJointMove<Machine>,
              joint: number,
            ): IAutoMovieMotionTravelTrack => ({
              type: "track",
              link,
              profile: {
                type: "minimum-jerk",
                start: index === 0 ? start : phases[index - 1]!.end,
                end,
                from,
                to,
              },
              ...(joint === 0 && index === 0 ? { finish: "grip" } : {}),
              ...(joint === 0 && index === carry.length ? { finish: "release" } : {}),
            }),
          ),
      ),
      loads: [
        {
          model: props.load,
          placement: props.loadPlacement,
          holder: props.holder,
          take: "grip",
          release: "release",
        },
      ],
    };
  }

  /** A fixed machine and its world placement. */
  interface IPlaced {
    model: NonNullable<IAutoMovieMotionMovementEntity["model"]>;
    placement: IAutoMovieRigidTransform;
  }
}
