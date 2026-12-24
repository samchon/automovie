import type {
  IAutoMovieGarmentSupport,
  IAutoMovieGarmentTopology,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsGarmentFabric as Fabric } from "../../garment/AutoMoviePhysicsGarmentFabric";
import type { IGarmentObstacle } from "../garment-barrier/IGarmentObstacle";
import { prepareGarmentContacts } from "../garment-barrier/prepareGarmentContacts";
import { GARMENT_STITCH } from "../garment-newton/GARMENT_STITCH";
import type { IGarmentLoad } from "../garment-newton/IGarmentLoad";
import type { IGarmentPin } from "../garment-newton/IGarmentPin";
import type { IGarmentTerm } from "../garment-newton/IGarmentTerm";
import { listGarmentTies } from "../garment-newton/listGarmentTies";
import { pinGarmentParticles } from "../garment-newton/pinGarmentParticles";
import { prepareGarmentIncrement } from "../garment-newton/prepareGarmentIncrement";
import { prepareGarmentRelaxation } from "../garment-newton/prepareGarmentRelaxation";
import { prepareGarmentSystem } from "../garment-newton/prepareGarmentSystem";
import { resistGarmentSliding } from "../garment-newton/resistGarmentSliding";
import { tieGarmentParticles } from "../garment-newton/tieGarmentParticles";
import { GARMENT_ACTIVATION } from "../garment-wear/GARMENT_ACTIVATION";
import { measureGarmentEdges } from "../garment-wear/measureGarmentEdges";

/**
 * Carry a sewn cloth through time beside moving surfaces.
 *
 * libuipc 60ff5bae (Apache-2.0), `src/backends/cuda/engine/advance_al.cu`: implicit
 * Euler steps whose contacts are an active set of linear constraints, solved by
 * `prepareGarmentRelaxation`. A step's velocity is the way its clear pose took. No
 * step size bounds its stability, and no contact is ever crossed.
 *
 * A step ends once a solve moves the cloth by less than the error of the implicit Euler
 * step itself, `h² x″ / 2`, as Hairer and Wanner, "Solving Ordinary Differential
 * Equations II", section IV.8, end a Newton iteration. That error vanishes for a cloth
 * at rest. There the step ends once a solve leaves the tensile strain of every face as
 * it was, or too small to reach the stretch limit's range if it changed as much again.
 */
export function prepareGarmentMotion(props: {
  topology: IAutoMovieGarmentTopology;
  potential: Fabric.IPotential;
  fabric: IAutoMovieGarmentSupport["fabric"];
  /** Ids of the closures that stay shut. */
  fastened?: readonly string[];
  /** Cloth positions clear of every surface. */
  start: Float64Array;
  /** The surfaces at the start. */
  surfaces: readonly IGarmentObstacle[];
  gravity: IAutoMovieVector3;
  /** Friction coefficient of a contact. */
  friction: (load: IGarmentLoad) => number;
  /** Seconds per step. */
  interval: number;
  /** Maximum Newton steps in each step. */
  steps: number;
}): {
  /** Cloth positions at the end of the last step. */
  positions: Float64Array;
  velocities: Float64Array;
  /** Where the surfaces' vertices stand at the end of the next step, in their order. */
  goal: Float64Array;
  /** Force in newtons that holds a pin of the last step. */
  reaction: (pin: IGarmentPin) => IAutoMovieVector3;
  advance: (step: {
    pins: readonly IGarmentPin[];
    /** Forget the velocities at both ends, as a cloth led to rest does. */
    resting?: boolean;
    terms?: readonly IGarmentTerm[];
  }) => ReturnType<ReturnType<typeof prepareGarmentRelaxation>["solve"]> & {
    /** Largest tensile strain of a face at the end of the step, and the one that the cloth may reach. */
    strain: number;
    stretch: number;
  };
} {
  const { topology, potential, fabric, surfaces, gravity, friction, interval, steps } = props;
  const { masses } = topology;
  const count: number = masses.length;
  const size: number = 3 * count;
  const square: number = interval * interval;
  const contacts = prepareGarmentContacts({
    count,
    held: new Set(),
    indices: topology.indices.map((i) => topology.particles[i]!),
    obstacles: surfaces,
    rest: measureGarmentEdges(topology),
    thickness: fabric.thickness,
    activation: GARMENT_ACTIVATION,
    moving: true,
  });
  contacts.positions.set(props.start);
  const cloth: Float64Array = contacts.positions.subarray(0, size);
  const still: Uint8Array = new Uint8Array(count);
  const system = prepareGarmentSystem(still);
  const increment = prepareGarmentIncrement({
    potential,
    cloth,
    masses,
    still,
    interval,
    add: system.add,
  });
  const relaxation = prepareGarmentRelaxation({
    increment,
    system,
    contacts,
    potential,
    masses,
    still,
    activation: GARMENT_ACTIVATION,
    interval,
  });
  const { goal } = relaxation;
  const velocities: Float64Array = new Float64Array(size);
  const before: Float64Array = new Float64Array(size);
  let pins: readonly IGarmentPin[] = [];
  const pin = pinGarmentParticles(cloth, masses, () => pins);
  const tie = tieGarmentParticles(
    cloth,
    listGarmentTies(topology, props.fastened),
    (): number => square * GARMENT_STITCH,
  );
  const slide = resistGarmentSliding({
    positions: contacts.positions,
    count,
    interval,
  });
  return {
    positions: cloth,
    velocities,
    goal,
    reaction: (one) => pin.reaction(one, square),
    advance: ({ pins: next, resting = false, terms = [] }) => {
      pins = next;
      if (resting) velocities.fill(0);
      before.set(cloth);
      const { free } = increment;
      for (let i: number = 0; i < size; i += 3) {
        free[i] = cloth[i]! + interval * velocities[i]! + square * gravity.x;
        free[i + 1] = cloth[i + 1]! + interval * velocities[i + 1]! + square * gravity.y;
        free[i + 2] = cloth[i + 2]! + interval * velocities[i + 2]! + square * gravity.z;
      }
      slide.begin(relaxation.loads(), goal, friction);
      const all: readonly IGarmentTerm[] = [pin, slide, tie, ...terms];
      const settles = (
        from: Float64Array,
        to: Float64Array,
        balanced: boolean,
      ): boolean => {
        if (!balanced) return false;
        let way: number = 0;
        let error: number = 0;
        for (let i: number = 0; i < size; ++i) {
          way += (to[i]! - from[i]!) ** 2;
          error += ((to[i]! - before[i]! - interval * velocities[i]!) / 2) ** 2;
        }
        if (way <= error) return true;
        const after: Float64Array = potential.tension(to);
        return potential.tension(from).every((strain, i) => {
          const change: number = Math.abs(strain - after[i]!);
          return change <= READ || after[i]! + change <= potential.loose;
        });
      };
      let result = relaxation.solve(all, settles, steps);
      let strain: number = Math.max(...potential.tension(cloth));
      while (result.done) {
        potential.hold(cloth);
        if (strain <= potential.stretch) break;
        // The limit has given too little so far.
        const left: number = steps - result.iterations;
        if (left === 0) result = { ...result, done: false };
        else {
          const next: typeof result = relaxation.solve(all, settles, left);
          result = { ...next, iterations: result.iterations + next.iterations };
          strain = Math.max(...potential.tension(cloth));
        }
      }
      for (let i: number = 0; i < size; ++i)
        velocities[i] = resting ? 0 : (cloth[i]! - before[i]!) / interval;
      return { ...result, strain, stretch: potential.stretch };
    },
  };
}

/** Tensile strain that a solve has to tell apart, one percent as stretch limits are written. */
const READ: number = 0.01;
