import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";
import type {
  IAutoMovieBallisticSolution,
  IAutoMovieMotionPropLaunch,
  IAutoMovieProjectile,
  IAutoMovieProjectileFlight,
  IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMoviePhysicsTrajectory } from "../../physics/dynamics/AutoMoviePhysicsTrajectory";
import { AIR_DENSITY } from "../physical-air/AIR_DENSITY";
import { prepareProjectileDragFlight } from "./prepareProjectileDragFlight";

/**
 * Correct a drag-free launch until the flight through still air meets its point.
 *
 * The flight stays in one vertical plane, so two unknowns meet two coordinates.
 * The aim fixes the third quantity: with a duration the unknowns are the two
 * launch speeds, with an elevation the speed and the time, with a speed the
 * elevation and the time. Each correction is Newton's on the state transition
 * matrix that is integrated along with the flight. A correction that does not
 * come nearer is halved.
 *
 * Orekit 456fa3608379 orbits/cr3bp/CR3BPDifferentialCorrection.java:156-235 and
 * test orbits/cr3bp/HaloOrbitTest.java:116,171-180.
 *
 * @param delta The way from release to point, world metres.
 * @param launch The launch without drag.
 * @param duration The seconds of the flight without drag.
 * @returns The corrected flight, or null where the drag leaves none.
 */
export function correctDragLaunch(
  delta: IAutoMovieVector3,
  aim: NonNullable<IAutoMovieMotionPropLaunch["aim"]>,
  launch: IAutoMovieVector3,
  duration: number,
  drag: Pick<IAutoMovieProjectile.IDrag, "coefficient" | "area" | "mass">,
): IAutoMovieBallisticSolution | null {
  interface IGuess {
    /** Horizontal and upward launch speed. */
    readonly u: number;
    readonly v: number;
    readonly time: number;
  }
  interface IArrival {
    readonly guess: IGuess;
    /** What is missing to the point. */
    readonly x: number;
    readonly y: number;
    readonly error: number;
    readonly velocity: IAutoMovieVector3;
    readonly step: number;
  }
  const range: number = Math.hypot(delta.x, delta.z);
  const gravity: IAutoMovieVector3 = Gravity.down();
  const k: number = (AIR_DENSITY *
    drag.coefficient *
    drag.area) /
    drag.mass /
    2;

  function arrive(guess: IGuess): IArrival | null {
    try {
      const flight: IAutoMovieProjectileFlight = prepareProjectileDragFlight(
        {
          origin: { x: 0, y: 0, z: 0 },
          velocity: { x: guess.u, y: guess.v, z: 0 },
          gravity,
          drag,
        },
        guess.time,
      );
      const { position, velocity }: IAutoMovieProjectileState = flight.at(
        guess.time,
      );
      const x: number = range - position.x;
      const y: number = delta.y - position.y;
      const error: number = Math.hypot(x, y);
      return Math3.overflowsBinary64(error)
        ? null
        : { guess, x, y, error, velocity, step: flight.step };
    } catch (cause) {
      if (cause instanceof RangeError) return null;
      throw cause;
    }
  }

  /** The arrival's change with the launch speeds, columns `u` and `v`. */
  function transition({ guess, step }: IArrival): readonly number[] {
    return AutoMoviePhysicsTrajectory.integrate({
      x0: [guess.u, guess.v, 0, 0, 1, 0, 0, 0, 0, 1], start: 0, end: guess.time, h: step,
      f(_t: number, s: readonly number[]) {
        const [u, v] = [s[0]!, s[1]!];
        const speed: number = Math.hypot(u, v);
        const dx: number[] = [-k * speed * u, gravity.y - k * speed * v];
        for (const i of [2, 6]) {
          const [du, dv] = [s[i + 2]!, s[i + 3]!];
          const growth: number = speed > 0 ? (u * du + v * dv) / speed : 0;
          dx.push(du, dv, -k * (speed * du + growth * u), -k * (speed * dv + growth * v));
        }
        return { dx };
      },
    }).value.at(guess.time).x;
  }

  let now: IArrival | null = arrive({
    u: Math.hypot(launch.x, launch.z),
    v: launch.y,
    time: duration,
  });
  let side: number | undefined;
  for (let i: number = 0; now !== null && now.error > Film.FILM_REFINEMENT; ++i) {
    if (i === CORRECTIONS) return null;
    const { guess, x, y, velocity, error }: IArrival = now;
    const phi: readonly number[] = transition(now);
    const [xu, yu, xv, yv] = [phi[2]!, phi[3]!, phi[6]!, phi[7]!];
    const speed: number = Math.hypot(guess.u, guess.v);
    // Columns of the first unknown and the second one.
    const first: readonly [number, number] = "duration" in aim
      ? [xu, yu]
      : aim.type === "angle"
        ? [
            (guess.u * xu + guess.v * xv) / speed,
            (guess.u * yu + guess.v * yv) / speed,
          ]
        : [guess.u * xv - guess.v * xu, guess.u * yv - guess.v * yu];
    const second: readonly [number, number] = "duration" in aim
      ? [xv, yv]
      : [velocity.x, velocity.y];
    const det: number = first[0] * second[1] - first[1] * second[0];
    // The sign changes where the low and the high arc of one speed meet. Beyond
    // it the correction would follow the other arc.
    side ??= Math.sign(det);
    if (det === 0 || Math.sign(det) !== side) return null;
    const a: number = (x * second[1] - y * second[0]) / det;
    const b: number = (first[0] * y - first[1] * x) / det;
    let next: IArrival | null = null;
    for (
      let share: number = 1;
      share * error > Film.FILM_REFINEMENT;
      share /= 2
    ) {
      const trial: IGuess = "duration" in aim
        ? { u: guess.u + share * a, v: guess.v + share * b, time: guess.time }
        : aim.type === "angle"
          ? {
              u: guess.u * (1 + share * a / speed),
              v: guess.v * (1 + share * a / speed),
              time: guess.time + share * b,
            }
          : { ...turned(guess, share * a), time: guess.time + share * b };
      if (
        trial.time <= 0 ||
        (!("duration" in
        aim) &&
        aim.type === "angle" &&
        speed + share * a <= 0)
      )
        continue;
      const reached: IArrival | null = arrive(trial);
      if (reached && reached.error < error) {
        next = reached;
        break;
      }
    }
    now = next;
  }
  if (!now) return null;
  const { u, v, time }: IGuess = now.guess;
  return {
    time,
    velocity: range > 0
      ? { x: (delta.x / range) * u, y: v, z: (delta.z / range) * u }
      : { x: 0, y: v, z: 0 },
  };

  function turned({ u, v }: IGuess, angle: number): Pick<IGuess, "u" | "v"> {
    const c: number = Math.cos(angle);
    const s: number = Math.sin(angle);
    return { u: u * c - v * s, v: u * s + v * c };
  }
}

/** Corrections after which a first guess counts as unsuited, as in Orekit's `MAX_ITER`. */
const CORRECTIONS: number = 30;
