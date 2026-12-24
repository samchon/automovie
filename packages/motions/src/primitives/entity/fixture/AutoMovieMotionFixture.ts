import type {
  IAutoMovieMotionCourseHop,
  IAutoMovieMotionFixture,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionStops,
  IAutoMovieMotionTravelBand,
  IAutoMovieMotionTravelIndexed,
  IAutoMovieMotionTravelTrack,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Installed fixtures: an escalator or moving walkway running, a playground
 * swing pumped, a seesaw rocked, a turntable pushed and an elevator riding
 * its trips.
 */
export namespace AutoMovieMotionFixture {
  /** A belt with its own rated incline and speed envelope. */
  export interface IConveyor<Link extends string>
    extends IPlaced, Omit<IAutoMovieMotionTravelBand, "type" | "link" | "ratings"> {
    band: Link;
    ratings: readonly IAutoMovieMotionTravelBand.IRating[];
  }

  /** The actual angular stop of the loaded suspension, in degrees. */
  export interface ISwing<Link extends string>
    extends IPlaced, Omit<IAutoMovieMotionFixture.ISwingProps<Link>, "entity" | "placement"> {
    limit: number;
  }

  /** Use the same car and door stops when asking whether the car is docked. */
  export interface IElevator extends IPlaced {
    stops: IAutoMovieMotionStops;
    landing: number;
    rated: IAutoMovieMotionFixture.IRated;
    doorDuration: number;
    trips: readonly IAutoMovieMotionFixture.ITrip[];
  }

  /** A hammock with a fixed line between the two anchors. */
  export interface IHammock<Link extends string>
    extends Omit<
      ISwing<Link>,
      "hanger" | "start" | "pumps" | "increment"
    > {
    /** The cradle's revolute link, with its axis through both anchors. */
    hanger: Link;

    /**
     * The first turning angle in degrees, from -15 through 15.
     *
     * @minimum -15
     * @maximum 15
     */
    start: number;
  }

  /** A spring-loaded pogo stick hopping in place. */
  export interface IPogo<Link extends string> {
    /** The stick, with its model origin at the moving spring attachment. */
    model: IPlaced["model"];

    /** A free prismatic tip with travel along +Y in the unrotated root frame. */
    tip: Link;

    /** Film second of the first touchdown. */
    start: number;

    /**
     * The effective rider mass and the in-place spring and support settings.
     *
     * @todo Waits for a hop that reads its support length from the tip's own link.
     *   Then `leg` goes; today nothing compares it with the model.
     */
    hop: Omit<IAutoMovieMotionCourseHop, "type" | "start" | "distance">;
  }

  /**
   * Sway a loaded hammock about its fixed anchor line without pumping.
   *
   * Rig the loaded cradle as a revolute link with both rope attachments on
   * its axis, and give the perpendicular distance to the occupied centre of
   * mass as `length`.
   *
   * @see {@link https://github.com/google-deepmind/dm_control/blob/9a220fc061bdd180eaf318b02b2b27afeeebbab1/dm_control/suite/pendulum.xml#L16-L20 | dm_control's gravity-loaded hinge, Apache-2.0}
   */
  export function hammock<Link extends string>(
    props: IHammock<Link>,
  ): IAutoMovieMotionMovementEntity {
    return swing({ ...props, pumps: 0, increment: 0 });
  }

  /**
   * Bounce a pogo stick repeatedly against one fixed ground point.
   *
   * Put the tip at `-hop.leg` on the model's Y axis in its rest pose. The tip
   * keeps its contact while the body sinks and rises on the spring.
   *
   * @see {@link https://github.com/erincatto/box2d/blob/178495ba35695aefe9c321e569d2277f06db3b90/src/prismatic_joint.c | Box2D's axial spring and joint limits, MIT}
   * @see {@link https://github.com/ethz-adrl/towr/blob/d6c6787aba07302b44cb6e19b9356abdb34be594/towr/src/monoped_gait_generator.cc | TOWR's alternating support and flight, BSD-3-Clause}
   */
  export function pogo<Link extends string>(
    props: IPogo<Link>,
  ): IAutoMovieMotionMovementEntity {
    return {
      type: "entity",
      model: props.model,
      course: { type: "hop", start: props.start, ...props.hop, distance: 0 },
      travels: [{ type: "planted", link: props.tip }],
    };
  }

  /**
   * Run a conveyor at its rated speed. Its treads stay level and its handrails
   * move with the treads under them. It publishes the `tread` cycle.
   */
  export function conveyor<Link extends string>(
    props: IConveyor<Link>,
  ): IAutoMovieMotionMovementEntity {
    const { model, placement, band, ...loop } = props;
    return {
      type: "entity",
      model,
      course: { type: "placement", placement },
      travels: [{ type: "band", link: band, ...loop }],
    };
  }

  /**
   * Swing a pumped playground swing.
   *
   * A pumped half swing ends one increment wider than it began, up to the
   * declared stop. The rest keep their amplitude. Seated pumping adds a fixed angle
   * every half swing (Wirkus, Rand and Ruina, "How to pump a swing", College
   * Math. J. 29:266, 1998). It publishes the `swing` cycle and a `turn<k>` cue
   * at each turning point after the first.
   *
   * @see {@link https://www.maa.org/pubs/CMJ_September98.html | College Mathematics Journal, September 1998}
   */
  export function swing<Link extends string>(
    props: ISwing<Link>,
  ): IAutoMovieMotionMovementEntity {
    const { model, placement, hanger, ...pendulum } = props;
    return {
      type: "entity",
      model,
      course: { type: "placement", placement },
      travels: [{ type: "swing", link: hanger, ...pendulum }],
    };
  }

  /**
   * Rock a seesaw between its ground stops on a rider's push-off cues.
   *
   * The beam holds level until `settle`, then goes down to `limit`. Each
   * push-off sends it to the other stop in the same time. It publishes
   * `release`, `landed`, then `push1`, `land1` and so on.
   *
   * @todo Waits for a declaration repeated on each cue as data. Then one push to
   *   the other stop is stated once and played at every push-off.
   */
  export function seesaw<Link extends string>(
    props: IPlaced & Omit<IAutoMovieMotionFixture.ISeesawProps<Link>, "entity" | "placement">,
  ): IAutoMovieMotionMovementEntity {
    const { beam, limit, rock } = props;
    return {
      type: "entity",
      model: props.model,
      course: { type: "placement", placement: props.placement },
      travels: [
        {
          type: "track",
          link: beam,
          after: props.settle,
          profile: { type: "minimum-jerk", start: 0, end: rock, from: 0, to: limit },
          begin: "release",
          finish: "landed",
        },
        ...props.pushes.map((
          push: number,
          index: number,
        ): IAutoMovieMotionTravelTrack => {
          const from: number = index % 2 === 0 ? limit : -limit;
          const stops = { from, to: -from };
          return {
            type: "track",
            link: beam,
            after: push,
            profile: { type: "minimum-jerk", start: 0, end: rock, ...stops },
            begin: `push${index + 1}`,
            finish: `land${index + 1}`,
          };
        }),
      ],
    };
  }

  /**
   * Push a turntable through an angle profile and let it coast at `release`
   * with the speed it then has. It publishes `push` and `release`.
   */
  export function turntable<Link extends string>(
    props: IPlaced & Omit<IAutoMovieMotionFixture.ITurntableProps<Link>, "entity" | "placement">,
  ): IAutoMovieMotionMovementEntity {
    return {
      type: "entity",
      model: props.model,
      course: { type: "placement", placement: props.placement },
      travels: [
        {
          type: "track",
          link: props.spindle,
          profile: props.push,
          release: props.release,
          begin: "push",
          finish: "release",
        },
      ],
    };
  }

  /**
   * Ride an elevator through its trips.
   *
   * Each trip shuts the doors, rides the car to its landing within the rated
   * limits and opens the doors there. The car's doors move at every stop and a
   * landing's doors only at their own. The k-th trip publishes `shut<k>`,
   * `depart<k>`, `arrive<k>` and `open<k>`.
   */
  export function elevator(props: IElevator): IAutoMovieMotionMovementEntity {
    return {
      type: "entity",
      model: props.model,
      course: { type: "placement", placement: props.placement },
      travels: [
        {
          type: "indexed",
          stops: props.stops,
          initial: props.landing,
          duration: props.doorDuration,
          rate: props.rated.speed,
          acceleration: props.rated.acceleration,
          jerk: props.rated.jerk,
          trips: props.trips.map(
            (
              trip: IAutoMovieMotionFixture.ITrip,
              index: number,
            ): IAutoMovieMotionTravelIndexed.ITrip => ({
              start: trip.start,
              to: trip.to,
              begin: `shut${index + 1}`,
              depart: `depart${index + 1}`,
              arrive: `arrive${index + 1}`,
              finish: `open${index + 1}`,
            }),
          ),
        },
      ],
    };
  }

  /** The rig and its fixed world frame. */
  interface IPlaced {
    model: NonNullable<IAutoMovieMotionMovementEntity["model"]>;
    placement: IAutoMovieRigidTransform;
  }
}
