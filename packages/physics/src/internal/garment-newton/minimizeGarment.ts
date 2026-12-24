import type { AutoMoviePhysicsGarmentFabric as Fabric } from "../../garment/AutoMoviePhysicsGarmentFabric";
import type { IGarmentContacts } from "../garment-barrier/IGarmentContacts";
import { GARMENT_STITCH } from "./GARMENT_STITCH";
import type { IGarmentLevel } from "./IGarmentLevel";
import type { IGarmentTerm } from "./IGarmentTerm";
import { approachGarmentTarget } from "./approachGarmentTarget";
import { holdGarmentLevels } from "./holdGarmentLevels";
import { prepareGarmentDescent } from "./prepareGarmentDescent";
import { projectGarmentSeams } from "./projectGarmentSeams";
import { tieGarmentParticles } from "./tieGarmentParticles";

/** Seconds per step, the `dt` of the source's garment project. */
const INTERVAL: number = 0.04;
/** Steps in GarmentCode's ten weightless frames at 60 per second, its `zero_gravity_steps`. */
const WEIGHTLESS: number = Math.ceil(10 / 60 / INTERVAL);
/** Travel in metres between frames, summed over the axes, its `static_threshold`. */
const STATIC: number = 3e-4;
/** Share of the particles that may travel further, its `non_static_percent`. */
const RESTLESS: number = 0.015;
/** Steps of the longest settling of a wrapped cloth, the source's two seconds. */
const LIMIT: number = Math.ceil(2 / INTERVAL);
/** Steps between two looks at its travel, the 100 ms of its `STRIDE`. */
const STRIDE: number = Math.ceil(0.1 / INTERVAL);
/**
 * Let a cloth come to rest under its weight, fabric, supports and contacts by
 * implicit Euler steps that each start without velocity.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0), `Python/Drivers/FEMDiscreteShellBase.py`,
 * `advance_one_time_step`, with `zeroVel` and without friction. The cloth is at
 * rest once no free particle's static residual force accelerates its mass beyond
 * `acceleration`.
 *
 * With `levels`, follow GarmentCode d449629979 (MIT),
 * `pygarment/meshgen/garment.py`, and `assets/Sim_props/default_sim_props.yaml`:
 * springs draw particles to horizontal planes, the weight starts after the first
 * steps (`update`), and the cloth is also at rest once few particles still travel
 * in a step (`is_static`).
 *
 * A step that uses up its Newton steps ends the fitting, as GarmentCode's
 * `simulation.py`, `run_sim`, fails a garment whose frame takes too long.
 *
 * A `wrapped` cloth ends once the cloth has
 * lain still for three looks in a row, but not before half a second, and after two
 * seconds it takes the stillest pose of the later half. Its solver goes on from a
 * step that did not converge.
 *
 * With `stitches`, springs draw the copies of each sewn vertex together. The
 * source ties a vertex to a point of an edge, ours to the vertex at the same
 * station of the other cut line. The source leaves its seams on these springs.
 * Ours become one vertex, so the resting copies then move to `close`, as the
 * source moves nodes to a constraint: the whole way at once, or while a contact
 * lies in it, by a step under a growing penalty first. Two copies drawn to their
 * common centre of mass store half their reduced mass times the squared gap.
 *
 * Positions start in `contacts.positions` and end there.
 *
 * @reference Humanoit 0.2, `scripts/cloth-bake/garment.py`, `settle_still`: when a
 *   wrapped cloth is still, its method alone.
 * @reference libuipc 60ff5bae (Apache-2.0), `src/backends/cuda/engine/advance_ipc.cu`,
 *   `check_newton_iter`: a step that did not converge.
 */
export function minimizeGarment(props: {
  potential: Fabric.IPotential;
  contacts: IGarmentContacts;
  masses: readonly number[];
  /** Particles that something holds in their places. */
  held: ReadonlySet<number>;
  weight: number;
  activation: number;
  offset: number;
  acceleration: number;
  /** Maximum Euler steps, and Newton steps in each. */
  steps: number;
  /** Planes of a garment just sewn, or none for a cloth at its place. */
  levels?: readonly IGarmentLevel[];
  /** The cloth starts wrapped around its wearer, so it only has to settle. */
  wrapped?: boolean;
  /** Pairs of particles that open seams draw together, none of them held. */
  stitches?: readonly (readonly [number, number])[];
  /** Pairs that stay two particles, held together by springs against their contact. */
  ties?: readonly (readonly [number, number])[];
  /** Revisit a stationary pose if a material constraint still needs tightening. */
  refine?: (positions: Float64Array) => boolean;
  /** Where the particles of a pose stand once the stitches have joined them. */
  close?: (positions: Float64Array) => Float64Array;
}): {
  steps: number;
  /**
   * Newton steps of all Euler steps together, and of the last one its root mean
   * square speed in m/s and the share of it taken.
   */
  iterations: number;
  speed: number;
  share: number;
  acceleration: number;
  /** Residual of the last linear solve relative to its right side, or null when its tangent was not positive definite. */
  linear: number | null;
  settled: boolean;
  /** Whether no seam is open. Contact can keep stitched copies from meeting. */
  closed: boolean;
} {
  const { potential, contacts, masses, held, weight, activation, offset, steps, levels, stitches = [], ties = [] } = props;
  const size: number = 3 * masses.length;
  const square: number = INTERVAL * INTERVAL;
  const x: Float64Array = contacts.positions.subarray(0, size);
  const begin: Float64Array = new Float64Array(size);
  const { free, linear, progress, refresh, descend } = prepareGarmentDescent({
    potential,
    contacts,
    masses,
    held,
    activation,
    offset,
    interval: INTERVAL,
    steps,
  });
  const reduced: readonly number[] = stitches.map(([a, b]) =>
    masses[a]! * masses[b]! / (masses[a]! + masses[b]!));
  let approach: ReturnType<typeof approachGarmentTarget> | undefined;
  const terms: readonly IGarmentTerm[] = [
    holdGarmentLevels(x, levels ?? [], square),
    tieGarmentParticles(x, stitches, (i): number =>
      approach ? approach.penalty() * reduced[i]! : square * GARMENT_STITCH,
    ),
    tieGarmentParticles(x, ties, (): number => square * GARMENT_STITCH),
  ];
  let peak: number = Infinity;
  const end = (
    step: number,
    settled: boolean,
    closed: boolean,
  ): ReturnType<typeof minimizeGarment> =>
    ({
      steps: step,
      ...progress(),
      acceleration: peak,
      linear: linear(),
      settled,
      closed,
    });

  if (props.wrapped) return settle();
  for (let step: number = 0; step < steps; ++step) {
    const weightless: boolean = levels !== undefined && step < WEIGHTLESS;
    begin.set(x);
    free.set(x);
    if (!weightless)
      for (let i: number = 0; i < masses.length; ++i)
        free[3 * i +
        1]! -= square * weight;
    const done: boolean | null = descend({
      terms,
      rest: (acceleration): boolean => {
        // At the start inertia carries only the weight, so this is the static residual.
        peak = acceleration;
        // Open seams still have to meet, however still the cloth lies.
        return !stitches.length && !weightless && peak <= props.acceleration;
      },
      gate: approach?.gate,
      relaxing: levels !== undefined,
      // The stitches draw the pieces together from where they were placed.
      travelling: step === 0 && stitches.length + ties.length > 0,
    });
    if (done === null) return end(step, true, true);
    if (!done) return end(step, false, false);
    if (!levels || weightless) continue;
    if (!approach) {
      let moving: number = 0;
      for (let i: number = 0; i < size; i += 3)
        if (Math.abs(x[i]! - begin[i]!) + Math.abs(x[i + 1]! - begin[i + 1]!) +
            Math.abs(x[i + 2]! - begin[i + 2]!) > STATIC) ++moving;
      if (moving > RESTLESS * masses.length) continue;
    }
    const closed: boolean = !stitches.length || meet();
    if (closed && props.refine?.(x)) continue;
    if (closed || approach?.stalled()) return end(step + 1, true, closed);
    approach = approachGarmentTarget(gap);
  }
  return end(steps, false, false);

  /** Let the cloth settle for a bounded time, and leave it in its stillest pose. */
  function settle(): ReturnType<typeof minimizeGarment> {
    const sampled: Float64Array = x.slice();
    let stillest: { travel: number; pose: Float64Array } | undefined;
    let quiet: number = 0;
    for (let step: number = 1; step <= LIMIT; ++step) {
      free.set(x);
      for (let i: number = 0; i < masses.length; ++i)
        free[3 * i +
        1]! -= square * weight;
      // A step that uses up its Newton steps leaves a clear pose, and the next goes on from it.
      // It falls onto its wearer in the first one, and its many contacts must not stop it all at once.
      descend({
        terms,
        relaxing: true,
        ...(step === 1 && { travelling: true, limit: FALL }),
      });
      if (step % STRIDE) continue;
      const travels: number[] = [];
      for (let i: number = 0; i < masses.length; ++i)
        if (!held.has(i)) travels.push(Math.hypot(
          x[3 * i]! - sampled[3 * i]!, x[3 * i + 1]! - sampled[3 * i + 1]!, x[3 * i + 2]! - sampled[3 * i + 2]!));
      const travel: number = travels.sort((a, b) => a - b)[Math.floor(
        SHARE * (travels.length - 1),
      )]!;
      sampled.set(x);
      quiet = travel < QUIET ? quiet + 1 : 0;
      if (step >= LIMIT / 4 && quiet >= 3) {
        if (!props.refine?.(x)) return end(step, true, true);
        quiet = 0;
        stillest = undefined;
      } else if (step >= LIMIT / 2 && travel < (stillest?.travel ??
        Infinity))
        stillest = { travel, pose: x.slice() };
    }
    if (stillest) x.set(stillest.pose);
    refresh();
    return end(LIMIT, true, true);
  }
  /** Join the copies at once, unless a contact lies in their way. */
  function meet(): boolean {
    const target: Float64Array = props.close!(x);
    for (let i: number = 0; i < size; ++i)
      contacts.steps[i] = target[i]! - x[i]!;
    if (contacts.advance(1) < 1) {
      if (
        !approach?.stalled() ||
        !projectGarmentSeams(contacts, stitches, target, steps)
      )
        return false;
      for (let i: number = 0; i < size; ++i)
        contacts.steps[i] = target[i]! - x[i]!;
      if (contacts.advance(1) < 1) return false;
    }
    x.set(target);
    refresh();
    return true;
  }
  /** Root of the summed squared gaps of the stitches. */
  function gap(): number {
    let sum: number = 0;
    for (const [a, b] of stitches)
      for (let k: number = 0; k < 3; ++k)
        sum += (x[3 * a +
        k]! -
        x[3 * b +
        k]!) ** 2;
    return Math.sqrt(sum);
  }
}
/** Newton steps of the first one, which falls onto the wearer. Those after it take what it leaves. */
const FALL: number = 40;
/** Share of the particles that must travel less than so many metres between two looks. */
const SHARE: number = 0.95;

const QUIET: number = 3e-3;
