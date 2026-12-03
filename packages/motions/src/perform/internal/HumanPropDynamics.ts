import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineGravity,
  AutoMovieEngineMath,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineShapeValidation,
  AutoMovieEngineVector3,
  AutoMovieEngineViolationCollector,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceArticulation,
  IAutoMovieBody,
  IAutoMovieConstraintViolation,
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropDynamics,
  IAutoMovieMotionTrajectoryInterval,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Props with mass and friction moved by the hands' force: a prop on the floor
 * slides under Newton's second law and Coulomb friction, a hinged prop turns
 * under its torque, and the pushing body leans so its weight balances the
 * reaction of the force it applies.
 *
 * - **Slide.** A prop of mass `m` at rest stays while the applied horizontal
 *   force is within the static friction `μs m g`; once moving it accelerates at
 *   `(F - μk m g) / m` against its motion (Coulomb's law), until it stops,
 *   where the static friction holds it again. Its position and speed are
 *   integrated at plan time by the engine's integrator, each stop located
 *   inside its step and the integration restarted there, so playback and seek
 *   read the same path.
 * - **Hinge.** A door of moment of inertia `I` about its hinge turns at `θ'' = τ
 *   / I` under the torque applied at its handle.
 * - **Lean.** A body pushing horizontally with a force `F` at the height `y` of
 *   its hands leans until its weight's moment about its feet, `M g h sin θ`,
 *   balances the push's reaction, `F y` (static moment balance).
 *
 * The prop's mass and its static and kinetic friction are its model's
 * (`IAutoMovieBody`), read by the caller; this module reads coefficients only.
 * First pass: rolling resistance is the kinetic coefficient the producer gives;
 * the push's force profile comes from the caller, since no pushing-strength
 * study has been read for it. `slideProp` offers the trajectory as the frame of
 * a prop in a performance. `hingeProp` supplies an articulation track. The film
 * authors each drive independently of the poses that follow the prop.
 */
export namespace HumanPropDynamics {
  /*
   * Give a prop a hinge track under an authored torque. The drive starts at
   * zero angle and speed. The performance holds its final angle.
   * Parameter prop: A prop with a named hinge and an articulation pose reader.
   * Parameter drive: The hinge id, scheduled start, duration, inertia and local
   * torque.
   * Returns: A shallow copy of the prop with the appended articulation track.
   * An inadmissible hinge, drive value, integration knot or
   * requested sample.
   */
  export function hingeProp(
    prop: IAutoMovieMotionHumanProp,
    drive: IAutoMovieMotionHumanPropDynamics.IHingeDrive,
  ): IAutoMovieMotionHumanProp {
    const articulation: string = drive.articulation;
    const subject: string = prop.subject;
    if (
      [...(prop.affordances ?? [])]
        .reverse()
        .find(({ id }: IAutoMovieAffordance): boolean => id === articulation)
        ?.kind !== "hinge" ||
      prop.articulate === undefined
    )
      throw new Error(`${subject}.${articulation}: expected a poseable hinge`);

    const duration: number = drive.duration;
    const inertia: number = drive.inertia;
    if (duration <= 0)
      throw new Error(
        `${subject}.${articulation}: expected a positive duration`,
      );
    if (inertia <= 0)
      throw new Error(
        `${subject}.${articulation}: expected a positive inertia`,
      );
    const start: IAutoMovieMotionHumanProp.ITrack["start"] = drive.start;

    const path: IAutoMovieIntegrateMotionTrajectory.ITrajectory = hinge(
      inertia,
      (t: number): number => drive.torque(t),
      0,
      duration,
      drive.breaks,
    );
    const affordances: readonly IAutoMovieAffordance[] = prop.affordances ?? [];
    const admit: ReturnType<
      typeof AutoMovieEngineAffordanceArticulation.prepareInput
    > = AutoMovieEngineAffordanceArticulation.prepareInput(
      affordances,
      articulation,
    );
    function travel(t: number): number {
      const degrees: number = path.at(t).x[0]! * (180 / Math.PI);
      const input: IAutoMovieAffordanceArticulation.IInput = admit(degrees);
      if (!input.success)
        throw new Error(
          `${subject}.${input.id}: hinge drive travel ${input.travel} at ${t}s is inadmissible (${input.kind})`,
        );
      return degrees;
    }

    // Refuse invalid integration knots at plan time and interpolated travel on read.
    for (const t of path.times) travel(t);
    const track: IAutoMovieMotionHumanProp.ITrack = {
      articulation,
      start,
      duration,
      travel,
    };
    return { ...prop, tracks: [...(prop.tracks ?? []), track] };
  }

  /*
   * Give a rigid prop a straight ground slide in a performance. The supplied
   * force is sampled at plan time. The prop starts at rest, keeps its
   * orientation and holds each boundary placement outside the drive's film
   * interval. Its local affordances travel with its frame.
   * Parameter prop: The rigid prop at its starting frame with body contact data.
   * Parameter drive: The horizontal direction, force in newtons and film interval.
   * Returns: A shallow copy of the prop with an authored `motion` reader.
   * When the prop already has an incompatible placement source
   * or lacks admissible body contact data, or when the drive has an invalid
   * direction, interval or sampled force.
   */
  export function slideProp(
    prop: IAutoMovieMotionHumanProp,
    drive: IAutoMovieMotionHumanPropDynamics.ISlideDrive,
  ): IAutoMovieMotionHumanProp {
    if (
      prop.motion !== undefined ||
      prop.worn !== undefined ||
      prop.mounted !== undefined ||
      prop.held !== undefined ||
      prop.point !== undefined ||
      prop.soft !== undefined
    )
      throw new Error(
        `${prop.subject}: a force-driven slide needs a rigid prop with a rest frame and local contacts`,
      );
    const body: IAutoMovieBody | undefined = prop.body;
    if (body?.friction === undefined || body.kineticFriction === undefined)
      throw new Error(
        `${prop.subject}: a force-driven slide needs both static and kinetic friction`,
      );
    const violations: AutoMovieEngineViolationCollector =
      new AutoMovieEngineViolationCollector();
    AutoMovieEngineShapeValidation.validateBody(
      body,
      `${prop.subject}.body`,
      violations,
    );
    violations.unitQuaternion(
      `${prop.subject}.frame.rotation`,
      prop.frame.rotation,
      "slide start rotation",
    );
    if (violations.items.length > 0)
      throw new Error(
        violations.items
          .map(
            (item: IAutoMovieConstraintViolation): string =>
              `${item.path}: ${item.expected}`,
          )
          .join(". "),
      );

    const length: number = Math.hypot(drive.direction.x, drive.direction.z);
    if (drive.direction.y !== 0 || length <= 0)
      throw new Error(
        `${prop.subject}: a force-driven slide needs a nonzero horizontal direction`,
      );
    const direction: IAutoMovieVector3 = {
      x: drive.direction.x / length,
      y: 0,
      z: drive.direction.z / length,
    };
    const frame: IAutoMovieRigidTransform = {
      position: { ...prop.frame.position },
      rotation: { ...prop.frame.rotation },
    };
    const mass: number = body.mass;
    const path: IAutoMovieIntegrateMotionTrajectory.ITrajectory = slide({
      start: drive.start,
      end: drive.end,
      ...(drive.breaks === undefined ? {} : { breaks: drive.breaks }),
      mass,
      friction: body.friction,
      kinetic: body.kineticFriction,
      force: (t: number): number => {
        const force: number = drive.force(t);
        if (force < 0)
          throw new Error(
            `${prop.subject}: a force-driven slide needs a nonnegative force with force and acceleration at ${t}s`,
          );
        return force;
      },
    });
    return {
      ...prop,
      motion: (t: number): IAutoMovieRigidTransform => ({
        position: AutoMovieEngineVector3.add(
          frame.position,
          AutoMovieEngineVector3.scale(direction, path.at(t).x[0]!),
        ),
        rotation: { ...frame.rotation },
      }),
    };
  }

  /*
   * A slide's distance and speed along the push.
   *
   * Coulomb's law switches at rest: a sliding prop decelerates at the kinetic
   * friction until its speed reaches zero, and is then held by the static
   * friction for as long as the push stays within it. A fixed step that
   * straddles the stop would carry the kinetic deceleration past it, so the
   * stop is located inside its step and the integration restarted there at
   * rest: the switching point of a discontinuous right-hand side (Hairer,
   * Nørsett and Wanner, Solving Ordinary Differential Equations I, section
   * II.6). Sample held spans at step midpoints and ends, locating release
   * within the first bracket over the static threshold. Integrate only the
   * kinetic spans and stop at the falling zero of speed on their Hermite
   * curve. At each declared jump in the push
   * (`ISlide.breaks`), integration ends and restarts from the same state,
   * reading the push from the corresponding side of the jump.
   * Parameter props: The prop and the force.
   * Returns: The trajectory of `[distance, speed]`, the integrator's step its
   * first piece's and its knots those of all its pieces.
   */
  export function slide(
    props: IAutoMovieMotionHumanPropDynamics.ISlide,
  ): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
    if (props.end <= props.start)
      throw new Error(
        `integrateMotionTrajectory: the interval ${props.start} to ${props.end} is not forward`,
      );
    const { mass } = props;
    const g: number = AutoMovieEngineGravity.STANDARD;
    const held: number = props.friction * mass * g;
    const braked: number = props.kinetic * mass * g;
    const h: number = AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();
    const pieces: IPiece[] = [];
    let x0: readonly number[] = [0, 0];
    for (const [start, end] of spans(props.start, props.end, props.breaks)) {
      const inside: (t: number) => number = prepareInside(start, end);
      function force(t: number): number {
        return props.force(inside(t));
      }
      function sliding(
        t: number,
        x: readonly number[],
      ): IAutoMovieIntegrateMotionTrajectory.IRate {
        return { dx: [x[1]!, (force(t) - braked) / mass] };
      }
      let second: number = start;
      while (second < end) {
        if (x0[1] === 0) {
          const release: number = slideRelease(second, end, h, force, held);
          if (release > second)
            pieces.push({
              end: release,
              path: heldSlide(second, release, h, x0[0]!),
            });
          second = release;
          if (second === end) break;

          // A falling event starting at zero needs its first positive lobe
          // bracketed on the launch step. Use the step's own Hermite data.
          const launchEnd: number = Math.min(end, second + h);
          if (launchEnd <= second)
            throw new Error(`A slide step cannot advance from ${second} s`);
          const launch: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
            AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
              f: sliding,
              x0,
              start: second,
              end: launchEnd,
              h: launchEnd - second,
            });
          const stop: number | undefined = launchSlideStop(
            launch.interval!(second),
          );
          if (stop !== undefined) {
            const distance: number = launch.at(stop).x[0]!;
            const rest: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
              heldSlide(stop, stop, h, distance);
            pieces.push({
              end: stop,
              path: {
                ...launch,
                end: stop,
                h,
                times: [second, stop],
                at: (t: number): IAutoMovieIntegrateMotionTrajectory.IState =>
                  t < stop ? launch.at(t) : rest.at(t),
              },
            });
            second = stop;
            x0 = [distance, 0];
            if (second === end)
              pieces.push({ end, path: rest });
            continue;
          }
          second = launch.end;
          pieces.push({ end: second, path: { ...launch, h } });
          x0 = launch.at(second).x;
          if (second === end) break;
        }
        const path: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
          AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
            f: sliding,
            x0,
            start: second,
            end,
            events: [
              {
                g: (_t: number, x: readonly number[]): number => x[1]!,
                direction: "falling",
              },
            ],
          });
        second = path.end;
        pieces.push({ end: second, path });
        x0 = path.at(second).x;
        if (path.stopped !== undefined) {
          x0 = [x0[0]!, 0];
          if (second === end)
            pieces.push({ end, path: heldSlide(end, end, h, x0[0]!) });
        }
      }
    }
    return joined(props.start, props.end, pieces);
  }

  /*
   * A hinged prop's turn under a torque, the integration ended and restarted at
   * each second the torque jumps at, the torque read on each side of it as that
   * side's limit.
   * Parameter inertia: The moment of inertia about the hinge, kg m².
   * Parameter torque: The torque about the hinge at a second, N m. Pure.
   * Parameter start: Start, seconds.
   * Parameter end: End, seconds.
   * Parameter breaks: The seconds the torque jumps at, none when absent.
   * Returns: The trajectory of `[angle, angular speed]`, radians.
   */
  export function hinge(
    inertia: number,
    torque: (t: number) => number,
    start: number,
    end: number,
    breaks?: readonly number[],
  ): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
    const pieces: IPiece[] = [];
    let x0: readonly number[] = [0, 0];
    for (const [from, to] of spans(start, end, breaks)) {
      const inside: (t: number) => number = prepareInside(from, to);
      const path: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
        AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
          f: (
            t: number,
            x: readonly number[],
          ): IAutoMovieIntegrateMotionTrajectory.IRate => ({
            dx: [x[1]!, torque(inside(t)) / inertia],
          }),
          x0,
          start: from,
          end: to,
        });
      pieces.push({ end: to, path });
      x0 = path.at(to).x;
    }
    return joined(start, end, pieces);
  }

  /*
   * The lean that balances a horizontal push's reaction, degrees forward, or
   * null when the body's weight cannot balance it.
   * Parameter mass: The body's mass, kilograms.
   * Parameter height: Its centre-of-mass height, metres.
   * Parameter force: The push, newtons, positive forward.
   * Parameter hands: The hands' height, metres.
   * Returns: Degrees, or null.
   */
  export function lean(
    mass: number,
    height: number,
    force: number,
    hands: number,
  ): number | null {
    const ratio: number =
      (force * hands) / (mass * AutoMovieEngineGravity.STANDARD * height);
    if (Math.abs(ratio) > 1) return null;
    return (Math.asin(ratio) * 180) / Math.PI;
  }

  /*
   * One integrated stretch of a drive, read up to its last second.
   */
  interface IPiece {
    end: number;
    path: IAutoMovieIntegrateMotionTrajectory.ITrajectory;
  }

  /** Locate the first observed departure from a held span. */
  function slideRelease(
    start: number,
    end: number,
    h: number,
    force: (t: number) => number,
    held: number,
  ): number {
    let below: number = start;
    if (force(start) > held) return start;
    while (below < end) {
      const step: number = below + h;
      const next: number = step > below ? Math.min(end, step) : end;
      const middle: number = below + (next - below) / 2;
      for (const above of [middle, next]) {
        if (force(above) > held) {
          // Equality includes a plateau. Bisect its strict positive exit,
          // since any earlier zero within the plateau still holds the prop.
          return AutoMovieEngineMath.bracketedBisection(
            (t: number): boolean => force(t) <= held,
            below,
            above,
            h * 2 ** -40,
          );
        }
        below = above;
      }
    }
    return end;
  }

  /** Remove the known zero at launch before finding a falling speed root. */
  function launchSlideStop(
    span: IAutoMovieMotionTrajectoryInterval,
  ): number | undefined {
    const duration: number = span.end - span.start;
    const initial: number = duration * span.first[1]!;
    const final: number = duration * span.last[1]!;
    const speed: number = span.endState[1]!;
    const linear: number = 3 * speed - 2 * initial - final;
    const square: number = initial - 2 * speed + final;
    const quotient = (u: number): number =>
      u === 1 ? speed : (square * u + linear) * u + initial;
    const minimum: number = square > 0 ? -linear / (2 * square) : 1;
    const high: number = minimum > 0 && minimum < 1 ? minimum : 1;
    // The one-sided drive sample can round a terminal zero a few ulps up.
    if (
      high === 1 &&
      final < 0 &&
      speed >= 0 &&
      speed <= Number.EPSILON * (initial - final)
    )
      return span.end;
    if (quotient(high) > 0) return undefined;
    const root: number = AutoMovieEngineMath.bracketedRoot(
      quotient,
      0,
      high,
      2 ** -40,
    );
    return span.start + duration * root;
  }

  /** Hold an exact rest state with no integration knots in its interior. */
  function heldSlide(
    start: number,
    end: number,
    h: number,
    distance: number,
  ): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
    const times: readonly number[] = start === end ? [start] : [start, end];
    return {
      start,
      end,
      h,
      knots: times.length,
      times,
      at: (): IAutoMovieIntegrateMotionTrajectory.IState => ({
        x: [distance, 0],
        q: null,
      }),
    };
  }

  /*
   * A drive's stretches between the seconds its input jumps at, those strictly
   * inside it, ascending and distinct.
   */
  function spans(
    start: number,
    end: number,
    breaks: readonly number[] = [],
  ): [number, number][] {
    const cuts: number[] = [
      start,
      ...[...breaks]
        .filter((t: number): boolean => t > start && t < end)
        .sort((a: number, b: number): number => a - b)
        .filter(
          (t: number, i: number, all: number[]): boolean =>
            i === 0 || t > all[i - 1]!,
        ),
      end,
    ];
    return cuts
      .slice(1)
      .map((to: number, i: number): [number, number] => [cuts[i]!, to]);
  }

  /*
   * A second held strictly inside a stretch, one rounding step in from each
   * end, so an input that jumps at an end is read as this stretch's side of
   * it.
   */
  function prepareInside(start: number, end: number): (t: number) => number {
    const least: number = start + ulp(start);
    const most: number = end - ulp(end);
    return (t: number): number => Math.min(most, Math.max(least, t));
  }

  /*
   * One rounding step of a second.
   */
  function ulp(x: number): number {
    return Math.max(Number.MIN_VALUE, Math.abs(x) * Number.EPSILON);
  }

  /*
   * The stretches' trajectories as one, each piece's knots within its span.
   */
  function joined(
    start: number,
    end: number,
    pieces: readonly IPiece[],
  ): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
    const last: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
      pieces[pieces.length - 1]!.path;
    const times: number[] = pieces.flatMap((p: IPiece, i: number): number[] =>
      p.path.times.filter(
        (t: number): boolean => t <= p.end && (i === 0 || t > pieces[i - 1]!.end),
      ),
    );
    return {
      start: start,
      end: end,
      h: pieces[0]!.path.h,
      knots: times.length,
      times,
      at: (t: number): IAutoMovieIntegrateMotionTrajectory.IState =>
        (pieces.find((p: IPiece): boolean => t < p.end)?.path ?? last).at(
          t,
        ),
    };
  }
}
