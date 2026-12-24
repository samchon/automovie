import type {
  IAutoMovieGarmentAerodynamics,
  IAutoMovieGarmentTopology,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsGarmentMotion as Motion } from "../../garment/AutoMoviePhysicsGarmentMotion";
import type { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";
import type { IGarmentObstacle } from "../garment-barrier/IGarmentObstacle";
import { prepareGarmentFabric } from "../garment-fabric/prepareGarmentFabric";
import type { IGarmentTerm } from "../garment-newton/IGarmentTerm";
import { GARMENT_ACTIVATION } from "../garment-wear/GARMENT_ACTIVATION";
import { measureSoftDomainPieces } from "../soft-body-topology/measureSoftDomainPieces";
import type { prepareGarmentBodies } from "./prepareGarmentBodies";
import { prepareGarmentChamber } from "./prepareGarmentChamber";
import { prepareGarmentMotion } from "./prepareGarmentMotion";
import { prepareGarmentWind } from "./prepareGarmentWind";

/**
 * Set a cloth in motion from where it lies now, with the air around and inside it. A cloth
 * that a cut has changed, or a piece that falls asleep, is set in motion again.
 */
export function prepareGarmentRun(props: {
  topology: IAutoMovieGarmentTopology;
  worn: Pick<Motion.IWorn, "pattern" | "fabric" | "stretch" | "fastened">;
  start: Float64Array;
  velocities: Float64Array;
  surfaces: readonly IGarmentObstacle[];
  gravity: IAutoMovieVector3;
  friction: number;
  interval: number;
  steps: number;
  air?: {
    aerodynamics: IAutoMovieGarmentAerodynamics;
    field: AutoMoviePhysicsWind.IField;
    bodies: ReturnType<typeof prepareGarmentBodies>;
    /** Pressure inside so far, in pascals. */
    pressure: number;
  };
}): IAutoMovieResult<{
  motion: ReturnType<typeof prepareGarmentMotion>;
  /** Loads of the air. */
  terms: readonly IGarmentTerm[];
  /** Read the air where the next step begins. */
  begin: (seconds: number) => void;
  pressure: () => number;
}, IAutoMovieGeometryError, null> {
  const { topology, worn, start, surfaces, gravity, friction, interval, steps, air } = props;
  const prepared = prepareGarmentFabric(topology, worn.pattern, worn.fabric, {
    stretch: worn.stretch,
    activation: GARMENT_ACTIVATION,
  });
  if (!prepared.success)
    return { success: false, value: null, errors: prepared.errors };
  const motion = prepareGarmentMotion({
    topology,
    potential: prepared.value.potential(),
    fabric: worn.fabric,
    start,
    surfaces,
    fastened: worn.fastened,
    gravity,
    friction: () => friction,
    interval,
    steps,
  });
  motion.velocities.set(props.velocities);
  if (!air)
    return { success: true, value: { motion, terms: [], begin: () => {}, pressure: () => 0 } };

  const { aerodynamics, field, bodies } = air;
  const { positions, velocities } = motion;
  const indices: readonly number[] = topology.indices.map(
    (draw) => topology.particles[draw]!,
  );
  const at: AutoMoviePhysicsWind.IField["at"] = (point, seconds) => bodies.shelter(
    point,
    field.at(point, seconds),
  );
  const breeze = prepareGarmentWind({
    indices,
    positions,
    velocities,
    aerodynamics,
    field: { ...field, at },
    interval,
  });
  const chamber = aerodynamics.chamber && prepareGarmentChamber({
    indices, positions, velocities, masses: topology.masses, chamber: aerodynamics.chamber, air: at,
    filled: bodies.contains, interval, pressure: air.pressure,
    rims: measureSoftDomainPieces({ id: "chamber", rest: Array.from(start), mass: [...topology.masses], indices: [...indices] })
      .flatMap((piece) => piece.boundaryCycles ?? []),
  });
  return {
    success: true,
    value: {
      motion,
      terms: [breeze.term, ...(chamber ? [chamber.term] : [])],
      begin: (seconds) => {
        breeze.begin(seconds);
        chamber?.begin(seconds);
      },
      pressure: () => chamber?.pressure() ?? 0,
    },
  };
}
