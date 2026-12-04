import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBallPlay,
  IAutoMovieMotionHumanBallPlayContact,
  IAutoMovieMotionHumanBallPlayDisc,
  IAutoMovieMotionHumanBallPlayHold,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanPropFlight } from "../../perform/internal/HumanPropFlight";
import { prepareReadHumanGrips } from "../../internal/human-contact-windows/prepareReadHumanGrips";

/*
 * Read one ball's play from a placed performance and test it against the gates
 * a sport credits (a hoop, a goal mouth, a cup).
 *
 * `read` joins the ball's hand grips into possessions and merges them with its
 * engine flights, so the same prop's custody and travel are one film-ordered
 * log. `crossing` scans the displayed ball, the frame every consumer renders,
 * for the first passage through a gate toward its credited side.
 */
export namespace HumanBallPlay {
  /*
   * The ball's holds, launches and contacts in film order.
   * Parameter self: The placed performance.
   * Parameter ball: Scene subject id of the ball.
   * Returns: The play; empty events for a ball never held or launched.
   */
  export function read(
    self: IAutoMovieMotionHumanPerformanceState,
    ball: string,
  ): IAutoMovieMotionHumanBallPlay {
    const events: IAutoMovieMotionHumanBallPlay.IEvent[] = [];

    // A possession is one performer's unbroken custody: hand grips by the
    // same performer that overlap or touch (a pickup handing over to a
    // two-hand pass hold) join into one span.
    const grips: IAutoMovieMotionHumanPerformanceState.IGrip[] =
      prepareReadHumanGrips(self, ball)()
        .filter(
          (grip: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
            grip.bone === undefined && grip.mount === undefined,
        )
        .sort(
          (
            a: IAutoMovieMotionHumanPerformanceState.IGrip,
            b: IAutoMovieMotionHumanPerformanceState.IGrip,
          ): number => a.start - b.start,
        );
    // A launch ends a possession: a grip that closes after the ball left the
    // hand begins a new one, however the hands' windows overlap (a dribbler
    // releasing and gathering the bounce).
    const flights: readonly IAutoMovieMotionHumanPropFlight.IFlight[] =
      HumanPropFlight.prepareFlights(self, ball)();
    let flight: number = 0;
    let latestLaunch: number = -Infinity;
    let open: IAutoMovieMotionHumanBallPlayHold | undefined;
    for (const grip of grips) {
      while (flight < flights.length && flights[flight]!.launch <= grip.start)
        latestLaunch = flights[flight++]!.launch;
      if (
        open !== undefined &&
        open.subject === grip.subject &&
        grip.start <= open.end &&
        latestLaunch <= open.start
      ) {
        open.end = Math.max(open.end, grip.end);
        if (!open.hands.includes(grip.side)) open.hands.push(grip.side);
        continue;
      }
      open = {
        kind: "hold",
        subject: grip.subject,
        hands: [grip.side],
        start: grip.start,
        end: grip.end,
        caught: grip.caught !== undefined,
      };
      events.push(open);
    }
    for (const event of events)
      if (event.kind === "hold")
        event.hands.sort(
          (a: AutoMovieHumanSide, b: AutoMovieHumanSide): number =>
            a.localeCompare(b),
        );
    for (const flight of flights) {
      events.push({
        kind: "launch",
        time: flight.launch,
        subject: flight.source.subject,
        action: flight.source.name,
        point: flight.projectile.origin,
        velocity: flight.projectile.velocity,
      });
      if (flight.contact !== undefined)
        events.push(contact(flight.end, flight.contact));

      // A continuation leg is timed from its flight's launch.
      for (const leg of flight.legs ?? [])
        if (leg.contact !== undefined)
          events.push(contact(flight.launch + leg.end, leg.contact));
    }
    events.sort(
      (
        a: IAutoMovieMotionHumanBallPlay.IEvent,
        b: IAutoMovieMotionHumanBallPlay.IEvent,
      ): number => start(a) - start(b),
    );
    return { ball, events };
  }

  /*
   * The scoring gate of a placed prop's published circular opening for a whole
   * ball. The opening states its centre, its +Y normal out of the side a ball
   * enters from and the clear radius inside its material. The gate credits a
   * passage from that side, against +Y, and a ball's centre inside its disc
   * clears the rim with its whole sphere. A grasp site, a cup or any other
   * role is no opening, and a ball wider than the opening cannot score.
   * Parameter opening: The prop's `circular-aperture` affordance.
   * Parameter frame: The prop's world frame.
   * Parameter ball: The ball's sphere radius, metres.
   * Returns: The disc gate for the ball's centre.
   * When the affordance is not a circular aperture with a radius, or the ball
   * does not fit through it.
   */
  export function opening(
    opening: IAutoMovieAffordance,
    frame: IAutoMovieRigidTransform,
    ball: number,
  ): IAutoMovieMotionHumanBallPlayDisc {
    if (opening.kind !== "circular-aperture" || opening.radius === undefined)
      throw new RangeError(
        `${opening.id} is a ${opening.kind}, not a circular opening a ball scores through`,
      );
    const radius: number = opening.radius - ball;
    if (radius <= 0)
      throw new RangeError(
        `a ${(2 * ball).toFixed(3)} m ball does not fit through ${opening.id}'s ${(2 * opening.radius).toFixed(3)} m clear opening`,
      );
    return {
      kind: "disc",
      centre: AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(
          frame.rotation,
          opening.frame.translation,
        ),
      ),
      normal: AutoMovieEngineVector3.normalize(
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.multiply(
            frame.rotation,
            opening.frame.rotation,
          ),
          { x: 0, y: -1, z: 0 },
        ),
      ),
      radius,
    };
  }

  /*
   * The first film second in a window at which a point fixed in the ball's
   * frame passes through a gate toward its credited side.
   *
   * The displayed frame is sampled every 1/240 s. A sign change of the signed
   * distance to the gate plane brackets a crossing, which bisection closes; the
   * crossing counts when it lies inside the gate. A ball that enters and leaves
   * the plane within one interval is not seen, which at 240 Hz needs a reversal
   * within about 4 ms.
   * Parameter performance: The placed performance.
   * Parameter ball: Scene subject id of the ball.
   * Parameter gate: The gate.
   * Parameter from: First film second of the window.
   * Parameter to: Last film second of the window.
   * Parameter offset: The tested point in the ball's frame, metres: its centre for
   * a sphere; the frame origin when absent.
   * Returns: The crossing, or undefined when the ball does not pass the gate in
   * the window.
   * For a malformed window, a non-unit normal, or a
   * rectangle whose up is not in its plane.
   */
  export function crossing(
    performance: Pick<IAutoMovieMotionHumanPerformance.IView, "prop">,
    ball: string,
    gate: IAutoMovieMotionHumanBallPlay.IGate,
    from: number,
    to: number,
    offset: IAutoMovieVector3 = { x: 0, y: 0, z: 0 },
  ): IAutoMovieMotionHumanBallPlay.ICrossing | undefined {
    if (to <= from) throw new RangeError("A gate window needs to > from");
    if (Math.abs(AutoMovieEngineVector3.length(gate.normal) - 1) > 1e-9)
      throw new RangeError("A gate normal must be a unit vector");
    if (
      gate.kind === "rectangle" &&
      (Math.abs(AutoMovieEngineVector3.length(gate.up) - 1) > 1e-9 ||
        Math.abs(AutoMovieEngineVector3.dot(gate.up, gate.normal)) > 1e-9)
    )
      throw new RangeError(
        "A rectangle gate's up must be a unit vector in its plane",
      );

    const inside: ReturnType<typeof prepareInside> = prepareInside(gate);
    const ballAt: (t: number) => IAutoMovieRigidTransform =
      performance.prop(ball);
    function point(t: number): IAutoMovieVector3 {
      const frame: IAutoMovieRigidTransform = ballAt(t);
      return AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, offset),
      );
    }
    function side(at: IAutoMovieVector3): number {
      return AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(at, gate.centre),
        gate.normal,
      );
    }

    const count: number = Math.ceil((to - from) / STEP);
    let before: number = from;
    let distance: number = side(point(before));
    for (let index: number = 1; index <= count; ++index) {
      const after: number = Math.min(to, from + index * STEP);
      const next: number = side(point(after));
      if (distance < 0 && next >= 0) {
        let low: number = before;
        let high: number = after;
        for (let round: number = 0; round < ROUNDS; ++round) {
          const middle: number = (low + high) / 2;
          if (side(point(middle)) < 0) low = middle;
          else high = middle;
        }
        const met: IAutoMovieVector3 = point(high);
        if (inside(met)) return { time: high, point: met };
      }
      before = after;
      distance = next;
    }
    return undefined;
  }

  /*
   * Whether a point on the gate plane lies inside the gate's region.
   */
  function prepareInside(
    gate: IAutoMovieMotionHumanBallPlay.IGate,
  ): (at: IAutoMovieVector3) => boolean {
    if (gate.kind === "disc") {
      const radiusSquared: number = gate.radius ** 2 + 1e-12;
      return (at: IAutoMovieVector3): boolean => {
        const local: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          at,
          gate.centre,
        );
        const along: number = AutoMovieEngineVector3.dot(local, gate.normal);
        return (
          AutoMovieEngineVector3.length(local) ** 2 - along ** 2 <=
          radiusSquared
        );
      };
    }
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      gate.up,
      gate.normal,
    );
    return (at: IAutoMovieVector3): boolean => {
      const local: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        at,
        gate.centre,
      );
      return (
        Math.abs(AutoMovieEngineVector3.dot(local, across)) <= gate.halfWidth &&
        Math.abs(AutoMovieEngineVector3.dot(local, gate.up)) <= gate.halfHeight
      );
    };
  }

  /*
   * A flight or leg contact as a play event.
   */
  function contact(
    t: number,
    met: IAutoMovieMotionHumanPropFlight.IContact,
  ): IAutoMovieMotionHumanBallPlayContact {
    return {
      kind: "contact",
      time: t,
      struck: met.struck,
      point: met.point,
      outcome: met.outcome,
    };
  }

  /*
   * An event's first film second.
   */
  function start(event: IAutoMovieMotionHumanBallPlay.IEvent): number {
    return event.kind === "hold" ? event.start : event.time;
  }
}

/*
 * Sampling interval of a gate scan, seconds: 240 Hz, ten times a 24 fps film
 * frame.
 */
const STEP: number = 1 / 240;

/*
 * Bisection rounds closing a bracketed crossing: 2^-40 of one step, below 1e-14
 * s.
 */
const ROUNDS: number = 40;
