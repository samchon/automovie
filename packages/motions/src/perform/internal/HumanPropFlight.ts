import {
  AutoMovieEngineAir,
  AutoMovieEngineKeyframeSearch,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanPropOutcome,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropHold,
  IAutoMovieMotionPropLaunch,
  IAutoMovieProjectile,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  prepareHumanPerformanceProp,
} from "../../internal/human-performance-reading/prepareHumanPerformanceProp";
import {
  readHumanPerformancePerson,
} from "../../internal/human-performance-reading/readHumanPerformancePerson";
import { HumanPropCatchHands } from "./HumanPropCatchHands";
import { HumanPropFlightFrame } from "./HumanPropFlightFrame";
import type { HumanPropLaunchRead } from "../../internal/prop-flight/HumanPropLaunchRead";
import { HumanPropOutcome } from "./HumanPropOutcome";
import { HumanPropSweep } from "./HumanPropSweep";
import type { IHumanPropFlightOwnership } from "../../internal/prop-flight/IHumanPropFlightOwnership";
import { collectHumanGrips } from "../../internal/prop-custody/collectHumanGrips";
import {
  findHumanProp,
} from "../../internal/action-placement";
import { placeHumanRebound } from "../../internal/human-performance-reading/placeHumanRebound";
import { prepareLaunchPropProjectile } from "../../internal/prop-flight/prepareLaunchPropProjectile";
import { prepareSelectHumanFlight } from "../../internal/prop-custody/prepareSelectHumanFlight";

/*
 * Props that fly: every launch an action publishes
 * (`IHumanActionPlan.launches`) turns its prop into the engine's flight
 * (`projectileAt`) from the launch until the next grip or launch takes custody.
 * Its contacts against people, props and the floor use the engine's one sweep
 * (`projectileFirstContact`). A staged grip records which launch it catches.
 *
 * A launched prop leaves from its displayed frame at the launch second (the
 * hand that held it lets go there) with the launch's velocity; a prop the
 * action sets on its way without holding it (a ball in a barrel) leaves from
 * the launch's point. Its rotation is kept, turned by the launch's attitude
 * when it gives one. A prop that names a `tip` point flies as a capsule from
 * its origin to its tip, so an arrow meets a body with its head; any other
 * flies as its origin's point, so a bottle meets the floor with its base.
 *
 * The flight carries the quadratic drag its model body declares
 * (`IAutoMovieBody.drag`), drag-free without it. What it meets is the one
 * sweep's (`HumanPropSweep`): every person but the launcher, the props that do
 * not fly and the floor. Flights do not meet each other, and a flying prop is
 * no collider. A spherical launch evaluates its physical centre and radius, and
 * projects that centre back to the original prop frame for display and capture.
 * An optional drag-free aim is solved from the displayed release.
 *
 * At its first contact the body's flight data decide what follows
 * (`HumanPropOutcome`): it sticks embedded, passes through, bounces or rolls
 * on; a prop whose data grant none stays where it struck, on the floor, riding
 * a struck prop or a struck person's bone. A bounce or a pass is swept again,
 * contact by contact, until the prop stays, rolls to rest or stops at a staged
 * grip or the end of the film. A flight still in the air at the film's end is
 * unended.
 */
export namespace HumanPropFlight {
  /*
   * A prop's flights in film order: those the performance prepared once it was
   * placed (`IAutoMovieMotionHumanPerformanceState.IPropState.flights`), or
   * those the placed performance gives now.
   * Parameter self: The performance.
   * Parameter subject: The prop.
   * Returns: Through an optional film second limiting a point-in-time read
   * during placement (full hit scans omit it, and completed performances always
   * use the final horizon), and without the hands a catch being planned takes
   * the prop with, left out of what every flight meets over their span
   * (`IAutoMovieMotionHumanPropReader.flightApproach`), the flights; a reading
   * with such hands is swept afresh, never the prepared one.
   * When the final flight does not reach a staged
   * interception.
   */
  export function prepareFlights(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): Flights {
    const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
      findHumanProp(self, subject);
    if (state === undefined)
      return (): readonly IAutoMovieMotionHumanPropFlight.IFlight[] => [];
    const swept: Flights = prepareSweep(self, state);
    return (
      through: number = Infinity,
      reserved: readonly HumanPropCatchHands.IApproach[] = [],
    ): readonly IAutoMovieMotionHumanPropFlight.IFlight[] =>
      reserved.length === 0 ? state.flights(through) : swept(through, reserved);
  }

  /*
   * Sweep a prop's flights from the placed launches: every launch flown in film
   * order, each until the next takes custody, with the staged interceptions
   * admitted once the schedule is resolved. What the performance prepares.
   * Parameter self: The performance.
   * Parameter state: The prop.
   * Returns: Through an optional film second and without the reserved hands
   * (`prepareFlights`), the flights.
   */
  export function prepareSweep(
    self: IAutoMovieMotionHumanPerformanceState,
    state: IAutoMovieMotionHumanPerformanceState.IPropState,
    seat?: (flight: IAutoMovieMotionHumanPropFlight.IFlight) => void,
  ): Flights {
    const { prop }: IAutoMovieMotionHumanPerformanceState.IPropState = state;
    const { subject }: IAutoMovieMotionHumanProp = prop;
    const admitted: ReturnType<typeof prepareAdmitCaptures> =
      prepareAdmitCaptures(self, state);
    return (
      through: number = Infinity,
      reserved: readonly HumanPropCatchHands.IApproach[] = [],
    ): readonly IAutoMovieMotionHumanPropFlight.IFlight[] => {
      // A launch reading its own prop while its flights are swept sees the
      // flights before it.
      if (state.flying !== undefined) return state.flying;
      const { launches, filmEnd }: ILaunches = collectLaunches(
        self,
        subject,
        through,
      );
      const final: boolean = !self.resolving && through === Infinity;
      if (launches.length === 0) {
        if (final) admitted([]);
        return [];
      }
      const grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] =
        state.grips ?? collectHumanGrips(self, subject, prop);
      const handover: Handover = prepareHandover(grips);
      const out: IAutoMovieMotionHumanPropFlight.IFlight[] = [];
      state.flying = out;
      try {
        for (const [index, launched] of launches.entries()) {
          const flight: IAutoMovieMotionHumanPropFlight.IFlight = fly(
            self,
            prop,
            grips,
            launched,
            launches[index + 1],
            filmEnd,
            reserved,
            handover,
          );
          out.push(flight);
          seat?.(flight);
        }
        if (final) {
          admitted(out);
          admitHandbacks(self, subject, out);
        }
      } finally {
        state.flying = undefined;
      }
      return out;
    };
  }

  /**
   * Prepare ownership for the synchronous probes of one placement solve.
   *
   * Contact changes a flight's pose, not its publication. A later release
   * or grip ends that publication. The caller admits the borrowed history
   * through its last probe before using it to plan the approach. A nested
   * sweep only sees its already flown prefix and keeps the exact live reader.
   */
  export function prepareOwnership(
    self: IAutoMovieMotionHumanPerformanceState,
    state: IAutoMovieMotionHumanPerformanceState.IPropState,
  ): IHumanPropFlightOwnership | undefined {
    if (
      !self.resolving ||
      state.activeFlight !== undefined ||
      state.flying !== undefined
    )
      return undefined;
    const { prop }: IAutoMovieMotionHumanPerformanceState.IPropState = state;
    const { launches }: ILaunches = collectLaunches(
      self,
      prop.subject,
      Infinity,
    );
    const grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] =
      state.grips ?? collectHumanGrips(self, prop.subject, prop);
    const handover: Handover = prepareHandover(grips);
    const history: readonly IFlightOwnership[] = launches.map(
      ({ time, launch: published }: ILaunched, index: number): IFlightOwnership => {
        const supersededAt: number | undefined = handover(
          time,
          launches[index + 1]?.time,
        );
        return {
          launch: time,
          published,
          ...(supersededAt === undefined ? {} : { supersededAt }),
        };
      },
    );
    const active: ReturnType<typeof prepareSelectHumanFlight<IFlightOwnership>> =
      prepareSelectHumanFlight(history, true);
    return {
      launchAt: (t: number): IAutoMovieMotionPropLaunch | undefined =>
        active(t)?.published,
      admit(through: number): HumanPropLaunchRead {
        const placed: ReturnType<
          typeof prepareSelectHumanFlight<IAutoMovieMotionHumanPropFlight.IFlight>
        > = prepareSelectHumanFlight(state.flights(through), true);
        return (t: number): IAutoMovieMotionPropLaunch | undefined =>
          placed(t)?.published;
      },
    };
  }

  /*
   * Find the latest flight still displaying this prop at the given film second.
   */
  export function prepareActive(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): (
    t: number,
    since?: number,
  ) => IAutoMovieMotionHumanPropFlight.IFlight | undefined {
    const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
      findHumanProp(self, subject);
    if (state === undefined) return (): undefined => undefined;
    return (t, since) => {
      const active =
        state.activeFlight ?? prepareSelectHumanFlight(state.flights(t));
      return active(t, since);
    };
  }

  /*
   * Read two frames of one approach, and any other on the same flight, without
   * resweeping it (`IAutoMovieMotionHumanPropReader.flightApproach`).
   * Parameter self: The performance.
   * Parameter subject: The prop.
   * Parameter reserved: The hands a catch being planned takes the prop with
   * (`prepareFlights`).
   * Returns: Of the film second at interception and an earlier one on the same
   * launch, the approach, if one flight owns both seconds.
   */
  export function prepareApproach(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
    reserved: readonly HumanPropCatchHands.IApproach[] = [],
  ): (
    t: number,
    before: number,
  ) => IAutoMovieMotionHumanPropReader.IFlightApproach | undefined {
    function prepareReserved(): (
      t: number,
    ) => IAutoMovieMotionHumanPropFlight.IFlight | undefined {
      const flights: Flights = prepareFlights(self, subject);
      const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
        findHumanProp(self, subject);
      return (t: number): IAutoMovieMotionHumanPropFlight.IFlight | undefined => {
        const swept: readonly IAutoMovieMotionHumanPropFlight.IFlight[] =
          flights(t, reserved);
        const active: IAutoMovieMotionHumanPropFlight.IFlight | undefined =
          prepareSelectHumanFlight(swept)(t);
        if (active !== undefined) return active;

        // Final placement prepares a catch again with its provisional
        // holds already on the film. Those hands can read their own
        // incoming boundary even though the held state owns that instant.
        let incoming: IAutoMovieMotionHumanPropFlight.IFlight | undefined;
        for (let i: number = swept.length - 1; i >= 0; --i) {
          const candidate: IAutoMovieMotionHumanPropFlight.IFlight = swept[i]!;
          if (candidate.launch > t) continue;
          incoming = candidate;
          break;
        }
        if (
          incoming === undefined ||
          incoming.capturedAt !== t ||
          incoming.supersededAt !== t ||
          state === undefined
        )
          return undefined;
        const grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] =
          (state.grips ?? collectHumanGrips(self, subject, state.prop)).filter(
            (grip): boolean => grip.start === t,
          );
        const receipt: IAutoMovieMotionPropHold.ICapture | undefined =
          grips[0]?.caught;
        return receipt?.launch === incoming.published &&
          grips.length === reserved.length &&
          reserved.every(({ subject, side, end }): boolean =>
            end === t &&
            grips.some(
              (grip): boolean =>
                grip.subject === subject &&
                grip.side === side &&
                grip.caught === receipt,
            ),
          )
          ? incoming
          : undefined;
      };
    }
    const active =
      reserved.length === 0 ? prepareActive(self, subject) : prepareReserved();
    return (
      t: number,
      before: number,
    ): IAutoMovieMotionHumanPropReader.IFlightApproach | undefined => {
      const flight: IAutoMovieMotionHumanPropFlight.IFlight | undefined =
        active(t);
      if (flight === undefined || before < flight.launch || before > t)
        return undefined;
      const frame: IAutoMovieRigidTransform = flight.frame(t);
      return {
        launch: flight.published,
        sample: flight.frame,
        frame,
        before: before === t ? frame : flight.frame(before),
      };
    };
  }

  /*
   * A prop's world frame at a film second from its latest flight launched at or
   * after `since` (the latest grip's start, which a launch after it ends), or
   * undefined when no such flight has been launched by then.
   * Parameter self: The performance.
   * Parameter subject: The prop.
   * Returns: Of a film second, and of the one before which a launch is
   * overtaken by a later grip, the frame, or undefined.
   */
  export function prepareFrame(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): (t: number, since: number) => IAutoMovieRigidTransform | undefined {
    const active: ReturnType<typeof prepareActive> = prepareActive(
      self,
      subject,
    );
    return (t: number, since: number): IAutoMovieRigidTransform | undefined =>
      active(t, since)?.frame(t);
  }

  /*
   * Check each staged grip against the completed, still uncached flight list.
   */
  function prepareAdmitCaptures(
    self: IAutoMovieMotionHumanPerformanceState,
    state: IAutoMovieMotionHumanPerformanceState.IPropState,
  ): (flights: readonly IAutoMovieMotionHumanPropFlight.IFlight[]) => void {
    const { prop }: IAutoMovieMotionHumanPerformanceState.IPropState = state;
    const { subject }: IAutoMovieMotionHumanProp = prop;
    return (
      flights: readonly IAutoMovieMotionHumanPropFlight.IFlight[],
    ): void => {
      let next: number = 0;
      for (const grip of state.grips ?? collectHumanGrips(self, subject, prop)) {
        const caught: IAutoMovieMotionPropHold.ICapture | undefined =
          grip.caught;
        if (caught === undefined) continue;

        // Both lists are in film order. The latest launch owns a tie, and
        // an earlier launch cannot regain custody after a later launch.
        while (next < flights.length && flights[next]!.launch <= grip.start)
          ++next;
        const flight: IAutoMovieMotionHumanPropFlight.IFlight | undefined =
          flights[next - 1];
        if (
          flight?.published === caught.launch &&
          grip.start <= (flight.supersededAt ?? Infinity) &&
          flight.capturedAt === grip.start
        ) {
          const displayed: IAutoMovieRigidTransform = flight.frame(grip.start);
          if (
            caught.matches(displayed) &&
            HumanPropCatchHands.prepareCloses(self, grip)(displayed)
          )
            continue;
        }
        // The action that took the staged hold names the refusal: a stageCatch,
        // or a production's own catch law. A capture grip is that hold's.
        const held: IAutoMovieMotionHumanSegment.IHeld =
          readHumanPerformancePerson(self, grip.subject).holds.find(
            (h: IAutoMovieMotionHumanSegment.IHeld): boolean =>
              h.prop === subject && h.start === grip.start && h.caught === caught,
          )!;
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          performer: grip.subject,
          act: held.source?.name ?? "the film's start",
          axis: "ball",
          value: subject,
          reason: `the final flight misses the staged interception at ${grip.start} s`,
          fix: "align the published launch and fit the receiving hand on an unobstructed path",
        });
      }
    };
  }

  /*
   * Verify opted-in palm handbacks after placement and collision resolution.
   * Legacy launches use no tagged predecessor.
   */
  function admitHandbacks(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
    flights: readonly IAutoMovieMotionHumanPropFlight.IFlight[],
  ): void {
    for (const [index, flight] of flights.entries()) {
      const incoming: IAutoMovieMotionPropLaunch | undefined =
        flight.published.continues;
      if (incoming === undefined) continue;

      const before: IAutoMovieMotionHumanPropFlight.IFlight | undefined =
        flights[index - 1];
      if (
        before?.published !== incoming ||
        before.launch >= flight.launch ||
        before.supersededAt !== flight.launch
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          performer: flight.source.subject,
          act: flight.source.name,
          axis: "ball",
          value: subject,
          reason:
            "the anchored launch does not own the ball at the final palm touch",
          fix: "anchor the immediate incoming ball launch",
        });

      const origin: IAutoMovieRigidTransform = before.frame(flight.launch);
      const next: IAutoMovieRigidTransform = flight.frame(flight.launch);
      const error: number = Math.hypot(
        origin.position.x - next.position.x,
        origin.position.y - next.position.y,
        origin.position.z - next.position.z,
      );
      const turn: IAutoMovieQuaternion = origin.rotation;
      const other: IAutoMovieQuaternion = next.rotation;
      const aligned: number = Math.hypot(
        turn.x - other.x,
        turn.y - other.y,
        turn.z - other.z,
        turn.w - other.w,
      );
      const negated: number = Math.hypot(
        turn.x + other.x,
        turn.y + other.y,
        turn.z + other.z,
        turn.w + other.w,
      );
      if (error > 1e-6 || Math.min(aligned, negated) > 1e-6)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          performer: flight.source.subject,
          act: flight.source.name,
          axis: "ball",
          value: subject,
          reason: `the final flight changes the ball's frame at the palm touch (${error} m position error)`,
          fix: "keep the ball at its displayed incoming frame",
        });

      const { sphere, touching }: IAutoMovieMotionPropLaunch = flight.published;
      if (
        sphere !== undefined &&
        touching !== undefined &&
        touching.length > 0 &&
        touching.every((side: AutoMovieHumanSide): boolean =>
          HumanPropCatchHands.prepareTouches(
            self,
            flight.source.subject,
            side,
            sphere,
          )(flight.launch, origin),
        )
      )
        continue;

      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        performer: flight.source.subject,
        act: flight.source.name,
        axis: "ball",
        value: subject,
        reason: "the final fitted palm misses the ball at the touch",
        fix: "bring the touching hand to the incoming sphere",
      });
    }
  }

  /*
   * Fly one launch to its first contact and on, by the outcome its body's data
   * give. The placed capture's hands over their fitted approach, and a catch
   * being planned's reserved hands, are left out of what it meets.
   */
  function fly(
    self: IAutoMovieMotionHumanPerformanceState,
    prop: IAutoMovieMotionHumanProp,
    grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
    { time, source, launch }: ILaunched,
    next: ILaunched | undefined,
    filmEnd: number,
    reserved: readonly HumanPropCatchHands.IApproach[],
    handover: Handover,
  ): IAutoMovieMotionHumanPropFlight.IFlight {
    // The prop leaves from where it is shown at the launch, when a grip
    // shows it there; a prop set on its way leaves from the launch's point.
    let held: boolean = false;
    let capture: number | undefined;
    let returning: number | undefined;
    const superseded: number | undefined = handover(time, next?.time);
    const rebound: IAutoMovieMotionPropLaunch.IRebound | undefined = launch.rebound;
    for (const grip of grips) {
      if (grip.start < time && grip.end >= time - 1e-6) held = true;
      if (grip.start <= time) continue;
      if (
        grip.start >= (next?.time ?? Infinity) ||
        grip.start > (superseded ?? Infinity)
      )
        break;
      if (grip.caught?.launch === launch) capture = grip.start;
      if (
        grip.rebound === launch && rebound !== undefined &&
        grip.subject === source.subject && grip.side === rebound.side &&
        Math.abs(grip.start - (source.offset + rebound.time)) <= 1e-9
      )
        returning = grip.start;
    }
    const shown: IAutoMovieRigidTransform = prepareHumanPerformanceProp(
      self,
      prop.subject,
    )(time);
    const start: IAutoMovieRigidTransform = {
      position: held ? shown.position : launch.point,
      rotation: launch.rotation ?? (held ? shown.rotation : prop.frame.rotation),
    };
    const drag: IAutoMovieProjectile.IDrag | undefined = HumanPropOutcome.drag(
      prop,
    );
    // If a cut removed the return, keep the original flight. The receiving
    // grip, when placed, supplies the same clock even to a bounded read.
    const velocity: IAutoMovieVector3 | undefined =
      rebound === undefined || returning === undefined ||
      returning !== superseded || drag !== undefined
        ? undefined
        : placeHumanRebound(self, prop, launch, rebound, {
          subject: source.subject, from: time, to: returning, shown: start,
        });
    const thrown: IAutoMovieProjectile = prepareLaunchPropProjectile(
      velocity === undefined ? launch : { ...launch, velocity },
      drag,
    )(start.position, start.rotation);
    const supersededAt: number | undefined =
      superseded !== undefined && superseded <= filmEnd
        ? superseded
        : undefined;
    const capturedAt: number | undefined =
      supersededAt === capture ? capture : undefined;
    const through: number = (supersededAt ?? filmEnd) - time;
    function prepareFlight(
      projectile: IAutoMovieProjectile,
    ): Omit<IAutoMovieMotionHumanPropFlight.IFlight, "frame"> {
      return {
        prop: prop.subject,
        launch: time,
        source,
        published: launch,
        projectile,
        at: AutoMovieEngineAir.prepareProjectile(projectile),
        end: Infinity,
        ...(supersededAt === undefined ? {} : { supersededAt }),
        ...(capturedAt === undefined ? {} : { capturedAt }),
      };
    }
    if (through <= 0) {
      const flight: ReturnType<typeof prepareFlight> = prepareFlight(thrown);
      return {
        ...flight,
        frame: HumanPropFlightFrame.prepareSample(self, flight),
      };
    }

    // A later launch that ends this flight meets the prop by its own fit,
    // so the props its performer holds then are that launch's to meet.
    const handback: HumanPropSweep.IHandback | undefined =
      next !== undefined && supersededAt === next.time
        ? {
            subject: next.source.subject,
            time: next.time,
            start: next.source.offset,
            hands: next.launch.touching ?? [],
          }
        : undefined;
    const friction: number | undefined = launch.sphere?.tangentialFriction;
    const outcomeProp: IAutoMovieMotionHumanProp =
      friction === undefined || prop.body === undefined
        ? prop
        : { ...prop, body: { ...prop.body, kineticFriction: friction } };
    const sweep: ReturnType<typeof HumanPropSweep.prepareSweep> =
      HumanPropSweep.prepareSweep(
        self,
        prop,
        source.subject,
        launch.sphere?.radius,
        [
          ...HumanPropCatchHands.forLaunch(launch, grips, capturedAt),
          ...reserved,
        ],
        handback,
      );
    const contactOf: ReturnType<typeof HumanPropFlightFrame.prepareContactOf> =
      HumanPropFlightFrame.prepareContactOf(self, outcomeProp, launch.sphere);
    function meet(
      p: IAutoMovieProjectile,
      base: number,
      leave?: string,
      departing?: string,
    ): HumanPropSweep.IResult {
      const result: HumanPropSweep.IResult = sweep(
        time + base,
        p,
        through - base,
        leave,
        departing,
      );
      return supersededAt !== undefined &&
        result.meeting !== null &&
        base + result.meeting.hit.time >= through
        ? { ...result, meeting: null }
        : result;
    }
    function settle(
      m: IAutoMovieMotionHumanPropOutcome.IMeeting,
      p: IAutoMovieProjectile,
      base: number,
    ): IAutoMovieMotionHumanPropFlight.IContact {
      return contactOf(m, p, time + base);
    }

    // A ball that starts resting on the floor and is kicked upward is
    // departing an existing support contact. Ask the engine to certify
    // clearance from that plane while retaining its later re-entry.
    const onFloor: boolean =
      (launch.sphere !== undefined || prop.points["tip"] === undefined) &&
      thrown.origin.y === (launch.sphere?.radius ?? 0);
    const { projectile, meeting: first }: HumanPropSweep.IResult = meet(
      thrown,
      0,
      undefined,
      onFloor && thrown.velocity.y > 0 ? "ground" : undefined,
    );
    const flight: ReturnType<typeof prepareFlight> = prepareFlight(projectile);
    if (first === null)
      return {
        ...flight,
        frame: HumanPropFlightFrame.prepareSample(self, flight),
      };
    const legs: IAutoMovieMotionHumanPropOutcome.ILeg[] = HumanPropOutcome.legs(
      {
        prop: outcomeProp,
        ...(launch.sphere === undefined
          ? {}
          : { sphereRadius: launch.sphere.radius }),
        projectile,
        meeting: first,
        horizon: through,
        meet,
        settle,
      },
    );
    const landed: Omit<IAutoMovieMotionHumanPropFlight.IFlight, "frame"> = {
      ...flight,
      end: time + first.hit.time,
      contact: settle(first, projectile, 0),
      ...(legs.length === 0 ? {} : { legs }),
    };
    return {
      ...landed,
      frame: HumanPropFlightFrame.prepareSample(self, landed),
    };
  }

  /*
   * A prop's flights through a film second, without the reserved hands.
   */
  type Flights = (
    through?: number,
    reserved?: readonly HumanPropCatchHands.IApproach[],
  ) => readonly IAutoMovieMotionHumanPropFlight.IFlight[];
}

/** Placed launch time and the earlier custody boundary, in film order. */
interface IFlightOwnership {
  launch: number;
  published: IAutoMovieMotionPropLaunch;
  supersededAt?: number;
}

/** The next launch or first strictly later grip that takes the prop. */
type Handover = (time: number, next: number | undefined) => number | undefined;

function prepareHandover(
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
): Handover {
  const firstAfter: (time: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      grips.length,
      (index: number): number => grips[index]!.start,
    );
  return (time: number, next: number | undefined): number | undefined => {
    const grip: IAutoMovieMotionHumanPerformanceState.IGrip | undefined =
      grips[firstAfter(time)];
    return grip !== undefined && grip.start < (next ?? Infinity)
      ? grip.start
      : next;
  };
}

/** The placed launches included in a sweep and that sweep's film horizon. */
interface ILaunches {
  launches: readonly ILaunched[];
  filmEnd: number;
}

function collectLaunches(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
  through: number,
): ILaunches {
  const launches: ILaunched[] = [];
  let filmEnd: number = self.resolving ? 0 : self.schedule.end;
  for (const person of self.people)
    for (const segment of [...person.segments, ...person.overlays]) {
      if (self.resolving) filmEnd = Math.max(filmEnd, segment.end);
      for (const launch of segment.motion.launches) {
        if (launch.prop !== subject) continue;
        const time: number = segment.offset + launch.time;
        if (
          time < segment.entryTime - 1e-9 ||
          time > segment.end + 1e-9 ||
          time > through
        )
          continue;
        launches.push({
          time,
          source: { ...segment, subject: person.performer.subject },
          launch,
        });
      }
    }

  // A catch can read the flight after the thrower's own action ends. An
  // unbounded final sweep instead uses the completed schedule's horizon.
  if (through < Infinity)
    filmEnd = self.resolving ? through : Math.min(filmEnd, through);
  launches.sort((a: ILaunched, b: ILaunched): number => a.time - b.time);
  return { launches, filmEnd };
}

/*
 * A published launch, placed.
 */
interface ILaunched {
  /* Its film second. */
  time: number;

  /* Its action, with its performer. */
  source: IAutoMovieMotionHumanPropFlight.IFlight["source"];

  /* The launch. */
  launch: IAutoMovieMotionPropLaunch;
}
