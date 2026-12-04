import {
  AutoMovieEngineAir,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEnginePhysicalProjectile,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanPropOutcome,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileState,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCollidersDistanceToSegment } from "../../internal/collider-distance/prepareHumanCollidersDistanceToSegment";
import { prepareHumanCollidersNearest } from "../../internal/collider-distance/prepareHumanCollidersNearest";
import {
  prepareHumanPerformanceBones,
} from "../../internal/human-performance-reading/prepareHumanPerformanceBones";
import {
  prepareHumanPerformanceProp,
} from "../../internal/human-performance-reading/prepareHumanPerformanceProp";
import {
  readHumanPerformancePerson,
} from "../../internal/human-performance-reading/readHumanPerformancePerson";
import {
  prepareHumanPerformanceProjectileRoot,
} from "../../internal/human-performance-reading/prepareHumanPerformanceProjectileRoot";
import { HumanPropCatchHands } from "./HumanPropCatchHands";
import { HumanPropSweepColliders } from "./HumanPropSweepColliders";
import { HumanPropSweepHands } from "./HumanPropSweepHands";
import { collectHumanGrips } from "../../internal/prop-custody/collectHumanGrips";
import { prepareHumanDisplaySpeed } from "../../internal/human-performance-reading/display/prepareHumanDisplaySpeed";
import { prepareHumanProjectileWindow } from "../../internal/prop-flight/prepareHumanProjectileWindow";

/*
 * The one sweep of a flying prop (`HumanPropFlight`): its flight from a film
 * second against every person but the launcher, read on their displayed bones
 * at each second and passed over while a bound around their root shows them out
 * of reach (the bounding-sphere reject), the props that do not fly but those
 * the launcher holds or wears as the flight starts (they go with the launcher)
 * and, through its fitted approach, those a later launch that ends the flight
 * holds (a bat striking the incoming ball), and the floor, through the engine's
 * one resolver (`AutoMovieEnginePhysicalProjectile.firstContact`). The step keeps the prop from
 * crossing the thinnest collider it may meet in one step, finger bones aside: a
 * finger is the stated blind spot. Displayed bones have no material speed
 * certificate here, so their colliders use the scan grid. The floor and a
 * stationary prop use the engine's fixed-collider certificate. A hull counts
 * by twice the depth of its vertices' centroid
 * inside it, the diameter of the largest ball about that point within it, which
 * no width of the hull is less than. A pass leaves the body it passes through
 * behind. A bounce separately names its resolved collider for the engine's
 * physical departure certificate; that collider stays eligible for later
 * entry.
 *
 * A prop that nothing grips, wears, mounts, tethers or moves over the sweep
 * stands in its frame at the sweep's start, a fixed frame whose shapes the
 * engine certifies a bounce's departure from by their supporting plane. A
 * person and a moving prop are opaque to the engine, so their own surface
 * motion classifies a contact at the sweep's start (Baraff 1989, SIGGRAPH,
 * "Analytical methods for dynamic simulation of non-penetrating rigid bodies":
 * colliding, resting or separating by the relative normal velocity): one the
 * prop leaves, its velocity relative to the surface's at the nearest point
 * pointing out along the normal, is no new impact, as Box2D's time of impact
 * treats a pair already touching (`b2TimeOfImpact`'s touching state), and the
 * pair is clear from the scan's own next grid second, where its gap is read
 * positive; an episode shorter than that step is the scan's stated blind spot.
 * A contact the prop does not leave stays a contact. A surface's velocity is
 * the central difference of its frame over a contact's time resolution
 * (`HumanPropOutcome.CONTACT_SECOND`), and the meeting carries it to the
 * bounce, which acts on the velocity relative to it.
 */
export namespace HumanPropSweep {
  /*
   * Sweep a flight from a film second against everyone but the launcher, the
   * props that do not fly and the floor, leaving one collider behind.
   * Parameter self: The performance.
   * Parameter prop: The flying prop.
   * Parameter launcher: The launcher's subject, who is no collider.
   * Parameter radius: An opt-in spherical radius in metres. Its supplied projectile
   * travels by its centre. Absent, use the prop's point or tip.
   * Parameter captureHands: Gripping hands owned by a staged capture during their
   * final approach. The remaining body surfaces continue to participate.
   * Parameter handback: The later launch that ends this flight, when one does. The
   * props its performer holds at that launch are left out from the start of
   * the launching action, whose own fit owns the meeting, to the end of the
   * sweep, and the hands that hold or touch them through that action's
   * approach.
   * Returns: Of the film second of a flight's zero, the flight, the seconds
   * after its zero the film still runs, the id of a collider to leave out (the
   * body a pass goes through) and the collider whose existing support or
   * rebound contact the projectile is leaving, the first meeting, or null when
   * it meets nothing before the horizon, with the flight used to find it.
   * Only the engine's certificate can defer a departing collider's initial
   * contact, and it continues to check later entry.
   */
  export function prepareSweep(
    self: IAutoMovieMotionHumanPerformanceState,
    prop: IAutoMovieMotionHumanProp,
    launcher: string,
    radius?: number,
    captureHands: readonly HumanPropCatchHands.IApproach[] = [],
    handback?: IHandback,
  ): (
    zero: number,
    projectile: IAutoMovieProjectile,
    horizon: number,
    leave: string | undefined,
    departing?: string,
  ) => IResult {
    const ground: IMet = {
      collider: AutoMovieEnginePhysicalProjectile.planeCollider(
        "ground",
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
      ),
      struck: (): IAutoMovieMotionHumanPropFlight.IStruck => ({
        kind: "ground",
      }),
      surface: undefined,
      shape: undefined,
    };
    // A later launch's touching hands (a deliberate deflection) and the hands
    // holding its instrument (a racket's grip) are left to that launch through
    // its action, as a staged catch's hands are: its fit owns the meeting of
    // the instrument and the hand that carries it.
    const approaches: readonly HumanPropCatchHands.IApproach[] =
      handback === undefined
        ? captureHands
        : [
            ...captureHands,
            ...HumanPropSweepHands.handbackSides(self, handback).map(
              (side: AutoMovieHumanSide): HumanPropCatchHands.IApproach => ({
                subject: handback.subject,
                side,
                start: handback.start,
                end: handback.time,
              }),
            ),
          ];
    const people: readonly Collide[] = self.people
      .filter(
        ({ performer }: IAutoMovieMotionHumanSegment.IPerson): boolean =>
          performer.subject !== launcher,
      )
      .map(
        (person: IAutoMovieMotionHumanSegment.IPerson): Collide =>
          preparePerson(self, person, approaches, radius),
      );
    const props: readonly Collide[] = self.props
      .filter(
        ({
          prop: other,
        }: IAutoMovieMotionHumanPerformanceState.IPropState): boolean =>
          other.subject !== prop.subject &&
          other.shapes !== undefined &&
          !HumanPropSweepHands.launched(self, other.subject),
      )
      .map(
        (state: IAutoMovieMotionHumanPerformanceState.IPropState): Collide =>
          prepareProp(self, state, launcher, radius, handback),
      );
    const tip: IAutoMovieVector3 | undefined =
      radius === undefined ? prop.points["tip"]?.point : undefined;
    const thinnest: ReturnType<typeof HumanPropSweepColliders.prepareThinnest> =
      HumanPropSweepColliders.prepareThinnest(self, launcher);
    return (
      zero: number,
      projectile: IAutoMovieProjectile,
      horizon: number,
      leave: string | undefined,
      departing?: string,
    ): IResult => {
      const span: ISpan = {
        zero,
        horizon,
        clear:
          radius === undefined
            ? undefined
            : prepareHumanProjectileWindow(projectile, horizon, radius),
      };
      const met: readonly IMet[] = [
        ground,
        ...people.flatMap((collide: Collide): readonly IMet[] => collide(span)),
        ...props.flatMap((collide: Collide): readonly IMet[] => collide(span)),
      ].filter(
        ({ collider }: IMet): boolean =>
          collider.id !== leave || collider === ground.collider,
      );
      const contact: AutoMovieEnginePhysicalProjectile.IFlightContact =
        AutoMovieEnginePhysicalProjectile.firstContactFlight(
          projectile,
          met.map(
            ({
              collider,
            }: IMet): IAutoMovieProjectileFirstContact.ICollider => collider,
          ),
          { start: 0, end: horizon },
          {
            radius: radius ?? 0,
            ...(tip === undefined ? {} : { tail: tip }),
            ...(departing === undefined ? {} : { departing }),
            thickness: thinnest(
              met.flatMap(
                ({ shape }: IMet): readonly IAutoMoviePhysicalShape[] =>
                  shape === undefined ? [] : [shape],
              ),
            ),
          },
        );
      const { hit, projectile: flown }: AutoMovieEnginePhysicalProjectile.IFlightContact =
        contact;
      if (hit === null) return { projectile: flown, meeting: null };
      const id: string = hit.collider!;
      const { struck, surface }: IMet = met.find(
        ({ collider }: IMet): boolean => collider.id === id,
      )!;

      // A moving surface's velocity at the contact, which the bounce leaves
      // relative to; the floor and a prop standing still are at rest.
      const state: IAutoMovieProjectileState =
        AutoMovieEngineAir.prepareProjectile(flown)(hit.time);
      return {
        projectile: flown,
        meeting: {
          hit,
          struck: struck(hit.point, zero + hit.time),
          collider: id,
          ...(surface === undefined
            ? {}
            : {
                surface: surface(state.position, end(state, tip), hit.time)
                  .velocity,
              }),
        },
      };
    };
  }

  /* The resolved leg, including its prepared flight for playback. */
  export interface IResult {
    readonly projectile: IAutoMovieProjectile;
    readonly meeting: IAutoMovieMotionHumanPropOutcome.IMeeting | null;
  }

  /*
   * The later launch that ends a flight, as the sweep leaves out the props its
   * performer holds at that launch.
   */
  export interface IHandback {
    /*
     * The performer whose later launch ends the flight.
     */
    subject: string;

    /*
     * The film second of that launch, where its own fit meets the prop.
     */
    time: number;

    /*
     * The film second the launching action starts, from which its fit owns the
     * approach.
     */
    start: number;

    /*
     * The launcher's hands that meet the prop at that launch
     * (`IAutoMovieMotionPropLaunch.touching`); none for a launch made with a
     * held instrument, whose holding hands the sweep reads from the grips.
     */
    hands: readonly AutoMovieHumanSide[];
  }

  /*
   * The flight segment's far end: its tail, or its point.
   */
  function end(
    state: IAutoMovieProjectileState,
    tip: IAutoMovieVector3 | undefined,
  ): IAutoMovieVector3 {
    return tip === undefined || state.rotation === undefined
      ? state.position
      : AutoMovieEngineVector3.add(
          state.position,
          AutoMovieEngineQuaternion.rotateVector(state.rotation, tip),
        );
  }

  /*
   * A person's collider, read on their displayed bones without the hands that
   * approach the prop, and passed over while a bound around their root shows
   * them out of reach.
   */
  function preparePerson(
    self: IAutoMovieMotionHumanPerformanceState,
    person: IAutoMovieMotionHumanSegment.IPerson,
    approaches: readonly HumanPropCatchHands.IApproach[],
    radius: number | undefined,
  ): Collide {
    const { subject, body } = person.performer;
    const id: string = `person:${subject}`;
    const reach: number = body.measure.stature;
    const reserved: readonly HumanPropCatchHands.IApproach[] =
      approaches.filter(
        (grip: HumanPropCatchHands.IApproach): boolean =>
          grip.subject === subject,
      );
    const omit: ReturnType<typeof HumanPropCatchHands.prepareOmit> =
      HumanPropCatchHands.prepareOmit(reserved);
    const shown: ReturnType<typeof prepareHumanPerformanceBones> =
      prepareHumanPerformanceBones(self, subject);
    const rooted: ReturnType<typeof prepareHumanPerformanceProjectileRoot> =
      prepareHumanPerformanceProjectileRoot(self, subject);
    const nearestOf: ReturnType<typeof prepareHumanCollidersNearest> =
      prepareHumanCollidersNearest(body);
    const segmentOf: ReturnType<typeof prepareHumanCollidersDistanceToSegment> =
      prepareHumanCollidersDistanceToSegment(body);
    function bones(t: number): IAutoMovieResolvedBones {
      const read: IAutoMovieResolvedBones = shown(t);
      return reserved.length === 0 ? read : omit(t, read);
    }
    // The struck bone's motion carries the surface point, read on the displayed
    // pose the sweep reads.
    function prepareCarried(
      bone: AutoMovieHumanoidBone,
    ): (t: number) => IAutoMovieRigidTransform {
      const only: readonly AutoMovieHumanoidBone[] = [bone];
      const index: number = AutoMovieEngineBoneIndex[bone];
      const read: ReturnType<typeof prepareHumanPerformanceBones> =
        prepareHumanPerformanceBones(self, subject, only);
      return (t: number): IAutoMovieRigidTransform =>
        AutoMovieEngineRigidTransform.bone(read(t)[index]!);
    }
    return ({ zero, horizon, clear }: ISpan): readonly IMet[] => {
      const fixed: IAutoMovieVector3 | undefined =
        clear === undefined
          ? undefined
          : prepareStillSweepRoot(person, zero, zero + horizon, rooted);
      // Keep the same scalar distance in the ordered scan. Removing an opaque
      // row can change the chosen scan, and even its positive gap can enter
      // the contact bracket. A clear window only removes the displayed reads.
      const outside: IAutoMovieVector3 | undefined =
        fixed !== undefined && clear?.(fixed, reach) === true
          ? fixed
          : undefined;
      function root(t: number): IAutoMovieVector3 {
        return outside ?? rooted(zero + t);
      }
      function gap(
        a: IAutoMovieVector3,
        b: IAutoMovieVector3,
        centre: IAutoMovieVector3,
      ): number {
        // The admitted finite sphere has no segment to project onto. This
        // is the same scaled norm the point-segment kernel uses at zero span.
        return outside !== undefined && a === b
          ? Math.hypot(a.x - centre.x, a.y - centre.y, a.z - centre.z) - reach
          : distanceFromRoot(a, b, centre, reach);
      }
      const surface: HumanPropSweepColliders.Surface = (
        a: IAutoMovieVector3,
        b: IAutoMovieVector3,
        t: number,
      ): HumanPropSweepColliders.ISurface => {
        const near: ReturnType<ReturnType<typeof nearestOf>> = nearestOf(
          bones(zero + t),
        )(a, b);
        return {
          normal: near.normal,
          velocity: HumanPropSweepColliders.preparePointVelocity(
            prepareCarried(near.bone),
          )(near.point, zero + t),
        };
      };
      return [
        {
          collider: {
            id,
            departure: HumanPropSweepColliders.prepareSeparating(surface),
            distance: (
              a: IAutoMovieVector3,
              b: IAutoMovieVector3,
              t: number,
            ): number => {
              const bound: number = gap(a, b, root(t));
              if (bound > (radius ?? 0)) return bound;
              return segmentOf(bones(zero + t))(a, b).distance;
            },
            nearest: (
              a: IAutoMovieVector3,
              b: IAutoMovieVector3,
              t: number,
            ): IAutoMovieProjectileFirstContact.INearest => {
              const centre: IAutoMovieVector3 = root(t);
              const bound: number = gap(a, b, centre);
              if (bound > (radius ?? 0))
                return {
                  distance: bound,
                  point: centre,
                  normal: { x: 0, y: 1, z: 0 },
                };
              const near: ReturnType<ReturnType<typeof nearestOf>> = nearestOf(
                bones(zero + t),
              )(a, b);
              return {
                distance: near.distance,
                point: near.point,
                normal: near.normal,
              };
            },
          },
          // The struck bone, with the same receiving-hand filter as the sweep.
          struck: (
            point: IAutoMovieVector3,
            t: number,
          ): IAutoMovieMotionHumanPropFlight.IStruck => ({
            kind: "person",
            subject,
            bone: nearestOf(bones(t))(point, point).bone,
          }),
          surface,
          shape: undefined,
        },
      ];
    };
  }

  /* Certify the fixed root for the settled film window, including its end. */
  function prepareStillSweepRoot(
    person: IAutoMovieMotionHumanSegment.IPerson,
    from: number,
    to: number,
    rooted: (t: number) => IAutoMovieVector3,
  ): IAutoMovieVector3 | undefined {
    const { entered, ready, segments } = person;
    if (entered === undefined || ready !== undefined || !Number.isFinite(to))
      return undefined;
    const last: number = segments.at(-1)?.end ?? Infinity;
    const start: number = Math.min(from, last);
    const end: number = Math.min(to, last);
    const segment: IAutoMovieMotionHumanSegment | undefined = entered(start);
    // The settled entry lookup only moves forward. One owner at both ends
    // excludes an intervening cut. Its ending tracks would still be half-open.
    if (
      segment === undefined ||
      entered(end) !== segment ||
      segment.composed.motion.tracks.some(
        (track): boolean => track.type !== "prop" && track.end <= end,
      )
    )
      return undefined;
    const velocity: IAutoMovieVector3 | undefined = prepareHumanDisplaySpeed(
      person,
      segment,
      { start, end },
    );
    return velocity?.x === 0 && velocity.y === 0 && velocity.z === 0
      ? rooted(from)
      : undefined;
  }

  /*
   * The signed lower bound of a body's distance before querying its colliders.
   */
  function distanceFromRoot(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    root: IAutoMovieVector3,
    reach: number,
  ): number {
    return AutoMovieEngineMath.preparePointSegmentDistance(a, b)(root) - reach;
  }

  /*
   * A prop's colliders, one a shape; none while the launcher carries it.
   */
  function prepareProp(
    self: IAutoMovieMotionHumanPerformanceState,
    {
      prop: other,
      grips: prepared,
      driven,
    }: IAutoMovieMotionHumanPerformanceState.IPropState,
    launcher: string,
    radius: number | undefined,
    handback: IHandback | undefined,
  ): Collide {
    const { subject } = other;
    const shapes: readonly IAutoMoviePhysicalShape[] = other.shapes!;
    const grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] =
      prepared ?? collectHumanGrips(self, subject, other);

    // What the next launcher holds as its launch ends this flight is that
    // launch's own instrument: a bat fitted to the incoming ball at the
    // strike. Its fitted approach owns the meeting, as a staged catch's
    // hands own theirs, so the sweep leaves the instrument out from the
    // launching action's start. Read as a collider, it closed the gap at
    // the horizon itself, each step a fresh read of the striker's fitted
    // arm (baseball pitch to bat stalled past three minutes).
    const handedBack: boolean =
      handback !== undefined &&
      grips.some(
        (g: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
          g.subject === handback.subject &&
          g.start <= handback.time &&
          g.end >= handback.time - 1e-6,
      );
    const extent: number = 2 * HumanPropSweepColliders.reach(shapes);
    const frame: ReturnType<typeof prepareHumanPerformanceProp> =
      prepareHumanPerformanceProp(self, subject);
    const velocity: ReturnType<
      typeof HumanPropSweepColliders.preparePointVelocity
    > = HumanPropSweepColliders.preparePointVelocity(frame);
    return ({ zero, horizon }: ISpan): readonly IMet[] => {
      // What the launcher holds or wears as the flight starts goes with the
      // launcher, who is no collider: a ball leaving a gun's muzzle starts
      // on the gun's own shape, and read as a collider the gun held the
      // sweep's step at the muzzle's zero gap, each step a fresh read of
      // the shooter's displayed pose (firearm_shot_launch ran 7 minutes).
      if (
        grips.some(
          (g: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
            g.subject === launcher && g.start <= zero && g.end >= zero - 1e-6,
        )
      )
        return [];
      function pose(t: number): IAutoMovieRigidTransform {
        return frame(zero + t);
      }
      const end: number = zero + horizon;
      const drive: IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan | undefined =
        driven?.at(end);
      // A prepared root writer takes precedence over any holder. The latest
      // writer that has begun by the sweep end covers any overlap with it.
      const independentlyMoving: boolean =
        drive !== undefined && zero < drive.end;
      const fixed: IAutoMovieRigidTransform | undefined = independentlyMoving
        ? undefined
        : HumanPropSweepHands.still(self, other, grips, zero, end);
      // While a person holds or wears the prop, it lies within that person's
      // reach of their root and its own reach of the hand, twice its extent:
      // the same bounding-sphere reject the person's own collider uses, so a
      // flight far from the holder never reads the holder's pose for it.
      const carried: readonly ICarried[] =
        fixed === undefined && !independentlyMoving
          ? HumanPropSweepHands.carriers(
              self,
              other,
              grips,
              zero,
              end,
            ).map(
              (
                grip: IAutoMovieMotionHumanPerformanceState.IGrip,
              ): ICarried => ({
                grip,
                reach: readHumanPerformancePerson(self, grip.subject).performer
                  .body.measure.stature,
                root: prepareHumanPerformanceProjectileRoot(
                  self,
                  grip.subject,
                ),
              }),
            )
          : [];
      const bound: HumanPropSweepColliders.Bound = (
        a: IAutoMovieVector3,
        b: IAutoMovieVector3,
        t: number,
      ): number => {
        const holder: ICarried | undefined = carried.find(
          ({ grip }: ICarried): boolean =>
            grip.start <= zero + t && grip.end >= zero + t,
        );
        return holder === undefined
          ? -Infinity
          : distanceFromRoot(
              a,
              b,
              holder.root(zero + t),
              holder.reach,
            ) - extent;
      };
      return shapes.map((shape: IAutoMoviePhysicalShape, k: number): IMet => {
        const shaped: IAutoMovieProjectileFirstContact.ICollider =
          AutoMovieEnginePhysicalProjectile.shapeCollider(
            `prop:${subject}:${k}`,
            shape,
            fixed ?? pose,
          );
        const placed: IAutoMovieProjectileFirstContact.ICollider =
          carried.length === 0
            ? shaped
            : HumanPropSweepColliders.culled(shaped, bound, radius ?? 0);

        // A moving prop's surface carries the point its frame carries.
        const surface: HumanPropSweepColliders.Surface = (
          a: IAutoMovieVector3,
          b: IAutoMovieVector3,
          t: number,
        ): HumanPropSweepColliders.ISurface => {
          const near: IAutoMovieProjectileFirstContact.INearest =
            placed.nearest(a, b, t);
          return {
            normal: near.normal,
            velocity: velocity(near.point, zero + t),
          };
        };
        const collider: IAutoMovieProjectileFirstContact.ICollider =
          fixed !== undefined
            ? placed
            : {
                ...placed,
                departure: HumanPropSweepColliders.prepareSeparating(surface),
              };
        return {
          collider: handedBack
            ? HumanPropSweepHands.until(collider, handback!.start - zero)
            : collider,
          struck: (): IAutoMovieMotionHumanPropFlight.IStruck => ({
            kind: "prop",
            subject,
          }),
          surface: fixed === undefined ? surface : undefined,
          shape,
        };
      });
    };
  }

  /*
   * A collider of one sweep, with what meeting it strikes.
   */
  interface IMet {
    /*
     * The collider.
     */
    collider: IAutoMovieProjectileFirstContact.ICollider;

    /*
     * What a contact at a world point and film second strikes.
     */
    struck: (
      point: IAutoMovieVector3,
      t: number,
    ) => IAutoMovieMotionHumanPropFlight.IStruck;

    /*
     * How its surface moves at its point nearest a flight segment; none at rest.
     */
    surface: HumanPropSweepColliders.Surface | undefined;

    /*
     * A prop's shape.
     */
    shape: IAutoMoviePhysicalShape | undefined;
  }

  /*
   * The span of one sweep.
   */
  interface ISpan {
    /*
     * The film second of the flight's zero.
     */
    zero: number;

    /*
     * Seconds after its zero the film still runs.
     */
    horizon: number;

    /* Whether the whole flight clears the existing root rejection sphere. */
    clear: ReturnType<typeof prepareHumanProjectileWindow>;
  }

  /*
   * A grip that carries a prop over a sweep.
   */
  interface ICarried {
    /*
     * The grip.
     */
    grip: IAutoMovieMotionHumanPerformanceState.IGrip;

    /*
     * How far its holder reaches, metres.
     */
    reach: number;

    /*
     * Where its holder's root stands at a film second.
     */
    root: ReturnType<typeof prepareHumanPerformanceProjectileRoot>;
  }

  /*
   * The colliders of one person or prop over a sweep.
   */
  type Collide = (span: ISpan) => readonly IMet[];
}
