import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionTrajectoryInterval,
  IAutoMovieProjectile,
  IAutoMovieProjectileDragInterval,
  IAutoMovieProjectileFlight,
  IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMoviePhysicsTrajectory } from "../../physics/dynamics/AutoMoviePhysicsTrajectory";
import { AIR_DENSITY } from "../physical-air/AIR_DENSITY";
import type { IProjectileDragSearch } from "./IProjectileDragSearch";
import { PROJECTILE_DRAG_INTEGRATION } from "./PROJECTILE_DRAG_INTEGRATION";
import type { ProjectileDragFlightChunk } from "./ProjectileDragFlightChunk";
import { flightProjectileDragFlightTime } from "./flightProjectileDragFlightTime";
import { projectileDragSearchStart } from "./projectileDragSearchStart";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const integrateMotionTrajectoryStepImplementation = AutoMoviePhysicsTrajectory.step;
const integrateMotionTrajectoryDynamics = AutoMoviePhysicsTrajectory.integrate;

const length = AutoMovieGeometryVector3.length;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * A projectile's flight under gravity and quadratic drag, read by time: `dx/dt
 * = v`, `dv/dt = gravity - k |vRel| vRel` with `k = rho Cd A / (2 m)` and
 * `vRel = v - wind`, solved by the engine's fixed-step integrator
 * (`integrateMotionTrajectory`, classical Runge-Kutta read by cubic Hermite).
 * https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/relative-velocity/
 *
 * The step is chosen once per flight by step doubling (Press et al., Numerical
 * Recipes, 3rd ed., 2007, sec. 17.2): from the integrator's own default step,
 * the step is halved until one step and two half steps from the launch differ,
 * divided by 15 (the fourth-order method's `2^4 - 1`), by no more than
 * `TOLERANCE` metres per second of the step, so the error over a flight of `T`
 * seconds in still air stays near `TOLERANCE T`. The still-air probe uses the
 * speed the flight can reach at most: a body faster than its terminal speed
 * `sqrt(|g| / k)` only slows, one slower only approaches it, so the speed never
 * exceeds the larger of the two, where the drag's acceleration is largest. With
 * zero drag and nonzero gravity the global speed bound is Infinity; the finite
 * launch speed suffices for the step probe because acceleration is constant.
 * With prescribed wind, the same probe uses the launch-relative airspeed.
 * The halving stops at the 52 bits of a double's mantissa, past which a step
 * cannot shrink.
 *
 * The flight is integrated in chunks of `CHUNK` steps, each started from the
 * previous chunk's end. A finite horizon prepares dense output through the
 * chunk containing its endpoint, as in SciPy 1.15.3 `solve_ivp` with
 * `dense_output`. Without a horizon only the launch chunk is retained.
 * Times before launch read the launch state. Projectile data must remain
 * unchanged while its reader is used.
 * @param projectile A projectile with drag.
 * @param through The optional last prepared second after launch.
 * @returns The flight's reader.
 * When launch vectors, speed/gravity norms, drag
 * coefficients or their derived positive-drag bound are invalid or
 * unrepresentable; reader methods reject an unbounded time or a read beyond
 * a prepared horizon.
 */
export function prepareProjectileDragFlight(
  projectile: IAutoMovieProjectile,
  through?: number,
): IAutoMovieProjectileFlight {
  const end: number | undefined =
    through === undefined ? undefined : flightProjectileDragFlightTime(through);
  const drag = projectile.drag;
  if (drag === undefined)
    throw new RangeError("projectile flight requires drag parameters");
  const density: number = drag.density ?? AIR_DENSITY;
  for (const [name, value] of [
    ["coefficient", drag.coefficient],
    ["area", drag.area],
    ["density", density],
  ] as const)
    if (value < 0)
      throw new RangeError(
        `projectile drag ${name} must be non-negative, but was ${value}`,
      );
  if (drag.mass <= 0)
    throw new RangeError(
      `projectile drag mass must be positive, but was ${drag.mass}`,
    );
  const zeroDrag: boolean =
    density === 0 || drag.coefficient === 0 || drag.area === 0;
  const k: number = zeroDrag
    ? 0
    : (density * drag.coefficient * drag.area) / drag.mass / 2;
  if (!zeroDrag && k === 0)
    throw new RangeError(
      "projectile drag factor must retain its positive magnitude",
    );
  // The density, coefficient and area product can overflow binary64.
  if (k === Infinity)
    throw new RangeError("projectile drag factor overflows binary64");
  const g: IAutoMovieVector3 = projectile.gravity;
  const wind: IAutoMovieProjectile.IDrag["wind"] =
    k === 0 ? undefined : drag.wind;
  function derivative(
    x: readonly number[],
    relativeX: number,
    relativeY: number,
    relativeZ: number,
  ): IAutoMovieIntegrateMotionTrajectory.IRate {
    const speed: number = Math.hypot(relativeX, relativeY, relativeZ);
    return {
      dx: [
        x[3]!,
        x[4]!,
        x[5]!,
        g.x - k * speed * relativeX,
        g.y - k * speed * relativeY,
        g.z - k * speed * relativeZ,
      ],
    };
  }
  const still: IAutoMovieIntegrateMotionTrajectory.IProps["f"] = (
    _t: number,
    x: readonly number[],
  ): IAutoMovieIntegrateMotionTrajectory.IRate =>
    derivative(x, x[3]!, x[4]!, x[5]!);
  const f: IAutoMovieIntegrateMotionTrajectory.IProps["f"] =
    wind === undefined
      ? still
      : (
          t: number,
          x: readonly number[],
        ): IAutoMovieIntegrateMotionTrajectory.IRate => {
          const air: IAutoMovieVector3 = wind(
            { x: x[0]!, y: x[1]!, z: x[2]! },
            t,
          );
          return derivative(
            x,
            x[3]! - air.x,
            x[4]! - air.y,
            x[5]! - air.z,
          );
        };
  const x0: number[] = [
    projectile.origin.x,
    projectile.origin.y,
    projectile.origin.z,
    projectile.velocity.x,
    projectile.velocity.y,
    projectile.velocity.z,
  ];

  const initial: IAutoMovieVector3 =
    wind === undefined
      ? projectile.velocity
      : subtract(projectile.velocity, wind({ ...projectile.origin }, 0));
  const v0: number = length(initial);
  const gravity: number = length(g);

  const terminal: number =
    gravity > 0 ? (k > 0 ? Math.sqrt(gravity / k) : Infinity) : 0;

  const fastest: number =
    wind === undefined ? Math.max(v0, terminal) : Infinity;
  const probeSpeed: number = k === 0 ? v0 : Math.max(v0, terminal);
  // Detect overflow in own gravity or probe-speed norms.
  if (
    AutoMovieGeometryMath.overflowsBinary64(gravity) ||
    AutoMovieGeometryMath.overflowsBinary64(probeSpeed)
  )
    throw new RangeError("projectile speed and gravity norms overflow binary64");

  // 1D collinear quadratic-drag closed form (still air, v0 parallel to g):
  // dv/dt = g - k |v| v solves in O(1) via tan/ln(cos) on ascent and
  // tanh/ln(cosh) or coth/ln(sinh) on descent, avoiding RK4 chunk integration.
  if (wind === undefined && k > 0 && gravity > 0) {
    const ux: number = g.x / gravity;
    const uy: number = g.y / gravity;
    const uz: number = g.z / gravity;
    const vAlong: number =
      projectile.velocity.x * ux +
      projectile.velocity.y * uy +
      projectile.velocity.z * uz;
    const perpX: number = projectile.velocity.x - vAlong * ux;
    const perpY: number = projectile.velocity.y - vAlong * uy;
    const perpZ: number = projectile.velocity.z - vAlong * uz;
    const vPerp: number = Math.hypot(perpX, perpY, perpZ);
    if (vPerp <= 1e-12 * Math.max(1, v0)) {
      const vT: number = terminal;
      const tau: number = vT / gravity;
      const invK: number = 1 / k;
      const logCosh = (x: number): number => {
        const ax: number = Math.abs(x);
        return ax + Math.log1p(Math.exp(-2 * ax)) - Math.LN2;
      };
      const logSinh = (x: number): number =>
        x < 1
          ? Math.log(Math.sinh(x))
          : x + Math.log1p(-Math.exp(-2 * x)) - Math.LN2;
      const phi0: number = vAlong < 0 ? Math.atan(-vAlong / vT) : 0;
      const tApex: number = vAlong < 0 ? tau * phi0 : 0;
      const logCosPhi0: number = vAlong < 0 ? Math.log(Math.cos(phi0)) : 0;
      const thetaSub: number = vAlong >= 0 && vAlong < vT
        ? Math.atanh(vAlong / vT)
        : 0;
      const logCoshSub: number = vAlong >= 0 && vAlong < vT
        ? logCosh(thetaSub)
        : 0;
      const thetaSup: number = vAlong > vT ? Math.atanh(vT / vAlong) : 0;
      const logSinhSup: number = vAlong > vT ? logSinh(thetaSup) : 0;
      const stateAt = (t: number): IAutoMovieProjectileState => {
        let s: number;
        let v: number;
        if (vAlong < 0) {
          if (t <= tApex) {
            const angle: number = phi0 - t / tau;
            v = -vT * Math.tan(angle);
            s = invK * (logCosPhi0 - Math.log(Math.cos(angle)));
          } else {
            const dt: number = t - tApex;
            const u: number = dt / tau;
            v = vT * Math.tanh(u);
            s = invK * (logCosPhi0 + logCosh(u));
          }
        } else if (vAlong < vT) {
          const u: number = thetaSub + t / tau;
          v = vT * Math.tanh(u);
          s = invK * (logCosh(u) - logCoshSub);
        } else if (vAlong > vT) {
          const u: number = thetaSup + t / tau;
          v = vT / Math.tanh(u);
          s = invK * (logSinh(u) - logSinhSup);
        } else {
          v = vT;
          s = vT * t;
        }
        return {
          position: {
            x: projectile.origin.x + s * ux,
            y: projectile.origin.y + s * uy,
            z: projectile.origin.z + s * uz,
          },
          velocity: { x: v * ux, y: v * uy, z: v * uz },
        };
      };
      // Choose an exact dyadic binary64 step <= min(defaultStep, 0.25 * tau) so
      // every grid boundary k * step is representable without rounding drift.
      const rawStep: number = Math.min(
        integrateMotionTrajectoryStepImplementation(),
        Math.max(1e-4, 0.25 * tau),
      );
      const step: number = powBinary64(2, Math.floor(Math.log2(rawStep)));
      const makeAnalyticFlight = (
        horizon?: number,
      ): IAutoMovieProjectileFlight => {
        const readTime = (t: number): number => {
          const time: number = flightProjectileDragFlightTime(t);
          if (horizon !== undefined && time > horizon)
            throw new RangeError("projectile flight time exceeds prepared horizon");
          return time;
        };
        interface IAnalyticSearchFlight extends IAutoMovieProjectileFlight {
          readonly [projectileDragSearchStart]?: (
            throughHorizon: number,
          ) => IProjectileDragSearch;
        }
        const flight: IAnalyticSearchFlight = {
          step,
          fastest,
          interval(t: number): IAutoMovieProjectileDragInterval {
            const time: number = readTime(t);
            let idx: number = Math.floor(time / step);
            let a: number = idx * step;
            let b: number = (idx + 1) * step;
            while (time < a) { idx -= 1; a = idx * step; b = (idx + 1) * step; }
            while (time >= b) { idx += 1; a = idx * step; b = (idx + 1) * step; }
            return { start: a, end: b, startState: stateAt(a), endState: stateAt(b) };
          },
          at(t: number): IAutoMovieProjectileState {
            return stateAt(readTime(t));
          },
          ...(horizon === undefined
            ? {
                [projectileDragSearchStart]: (
                  throughHorizon: number,
                ): IProjectileDragSearch => ({
                  flight: makeAnalyticFlight(flightProjectileDragFlightTime(throughHorizon)),
                  finish: (): IAutoMovieProjectileFlight => flight,
                }),
              }
            : {}),
        };
        return flight;
      };
      return makeAnalyticFlight(end);
    }
  }
  const along: IAutoMovieVector3 =
    v0 > 0
      ? scale(initial, probeSpeed / v0)
      : gravity > 0
        ? scale(g, probeSpeed / gravity)
        : { x: 0, y: 0, z: 0 };
  const probe: number[] = [...x0.slice(0, 3), along.x, along.y, along.z];
  let h: number =
    integrateMotionTrajectoryStepImplementation();
  for (let halving: number = 0; halving < 52; halving++) {
    const whole: number[] =
      integrateMotionTrajectoryDynamics({
        f: still,
        x0: probe,
        start: 0,
        end: h,
        h,
      }).value.at(h).x;
    const halves: number[] =
      integrateMotionTrajectoryDynamics({
        f: still,
        x0: probe,
        start: 0,
        end: h,
        h: h / 2,
      }).value.at(h).x;
    const error: number =
      Math.hypot(
        halves[0]! - whole[0]!,
        halves[1]! - whole[1]!,
        halves[2]! - whole[2]!,
      ) / 15;
    if (error <= PROJECTILE_DRAG_INTEGRATION.tolerance * h) break;
    if (halving === 51)
      throw new RangeError("projectile integration step is unresolved");
    h /= 2;
  }

  const span: number = PROJECTILE_DRAG_INTEGRATION.chunk * h;
  function chunkIndex(t: number): number {
    const index: number = Math.floor(t / span);
    if (index >= powBinary64(2, 32) - 1)
      throw new RangeError("projectile flight requires too many chunks");
    if (t < index * span) return index - 1;
    if (t >= (index + 1) * span) return index + 1;
    return index;
  }
  function integrate(
    index: number,
    start: number[],
  ): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
    return integrateMotionTrajectoryDynamics({
      f,
      x0: start,
      start: index * span,
      end: (index + 1) * span,
      h,
    }).value;
  }
  const launch: IAutoMovieIntegrateMotionTrajectory.ITrajectory = integrate(
    0,
    x0,
  );
  function advance(
    index: number,
    previous: ProjectileDragFlightChunk,
  ): ProjectileDragFlightChunk {
    return integrate(index, previous.at(previous.end).x);
  }
  function replay(
    index: number,
    first: number,
    seed: ProjectileDragFlightChunk,
  ): ProjectileDragFlightChunk {
    let trajectory: ProjectileDragFlightChunk = seed;
    for (let c: number = first + 1; c <= index; c++)
      trajectory = advance(c, trajectory);
    return trajectory;
  }

  // Keep whole chunks so the last read still exposes the original cubic
  // interval even at a chunk join. Like SciPy's OdeSolution, each saved local
  // interpolant is selected by time.
  // https://docs.scipy.org/doc/scipy-1.15.3/reference/generated/scipy.integrate.OdeSolution.html
  function extend(
    chunks: ProjectileDragFlightChunk[],
    index: number,
  ): ProjectileDragFlightChunk {
    if (index >= powBinary64(2, 32) - 1)
      throw new RangeError("projectile flight requires too many chunks");
    for (let c: number = chunks.length; c <= index; c++)
      chunks.push(advance(c, chunks[c - 1]!));
    return chunks[index]!;
  }
  function reader(
    chunk: (index: number) => ProjectileDragFlightChunk,
    horizon?: number,
  ): IAutoMovieProjectileFlight {
    function trajectory(t: number): ProjectileDragFlightChunk {
      if (horizon !== undefined && t > horizon)
        throw new RangeError("projectile flight time exceeds prepared horizon");
      return chunk(chunkIndex(t));
    }
    return {
      step: h,
      fastest,
      interval(t: number): IAutoMovieProjectileDragInterval {
        const time: number = flightProjectileDragFlightTime(t);
        const data: IAutoMovieMotionTrajectoryInterval =
          trajectory(time).interval!(time);
        return {
          start: data.start,
          end: data.end,
          startState: {
            position: {
              x: data.startState[0]!,
              y: data.startState[1]!,
              z: data.startState[2]!,
            },
            velocity: {
              x: data.first[0]!,
              y: data.first[1]!,
              z: data.first[2]!,
            },
          },
          endState: {
            position: {
              x: data.endState[0]!,
              y: data.endState[1]!,
              z: data.endState[2]!,
            },
            velocity: { x: data.last[0]!, y: data.last[1]!, z: data.last[2]! },
          },
        };
      },
      at(t: number): IAutoMovieProjectileState {
        const time: number = flightProjectileDragFlightTime(t);
        const x: number[] = trajectory(time).at(time).x;
        return {
          position: { x: x[0]!, y: x[1]!, z: x[2]! },
          velocity: { x: x[3]!, y: x[4]!, z: x[5]! },
        };
      },
    };
  }
  if (end !== undefined) {
    const chunks: ProjectileDragFlightChunk[] = [launch];
    extend(chunks, chunkIndex(end));
    return reader(
      (index: number): ProjectileDragFlightChunk => chunks[index]!,
      end,
    );
  }
  function unrestricted(
    retained: readonly ProjectileDragFlightChunk[],
  ): IAutoMovieProjectileFlight {
    const last: number = retained.length - 1;
    const seed: ProjectileDragFlightChunk = retained[last]!;
    const flight: IAutoMovieProjectileFlight = reader(
      (index: number): ProjectileDragFlightChunk =>
        index <= last ? retained[index]! : replay(index, last, seed),
    );
    interface ISearchableFlight extends IAutoMovieProjectileFlight {
      readonly [projectileDragSearchStart]: (
        through: number,
      ) => IProjectileDragSearch;
    }
    const searchable: ISearchableFlight = {
      ...flight,
      [projectileDragSearchStart]: startSearch,
    };
    function startSearch(through: number): IProjectileDragSearch {
      // Each search keeps its own extension of the original dense output.
      let extended: ProjectileDragFlightChunk[] | undefined;
      function read(index: number): ProjectileDragFlightChunk {
        return index <= last
          ? retained[index]!
          : extend((extended ??= retained.slice()), index);
      }
      return {
        flight: reader(read, flightProjectileDragFlightTime(through)),
        finish(lastTime: number): IAutoMovieProjectileFlight {
          const end: number = chunkIndex(
            flightProjectileDragFlightTime(lastTime),
          );
          if (end <= last) return searchable;
          read(end);
          return unrestricted(extended!.slice(0, end + 1));
        },
      };
    }
    return searchable;
  }
  return unrestricted([launch]);
}
