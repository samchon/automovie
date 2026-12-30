import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidState,
} from "@automovie/interface";

import type { IFluidReplay } from "./IFluidReplay";
import { advanceFluidReplay } from "./advanceFluidReplay";

/**
 * Replay a caller-admitted fluid domain from its authored depths and still
 * faces to one absolute step of its fixed clock, on the Arakawa C grid with
 * upwind continuity, a per-donor positivity limiter and explicit ledgers.
 *
 * @reference Arakawa and Lamb, Computational Design of the Basic Dynamical
 *   Processes of the UCLA General Circulation Model, Methods in Computational
 *   Physics 17, 1977: staggered C-grid placement of depths and face velocities.
 * @reference LeVeque, Finite Volume Methods for Hyperbolic Problems, Cambridge
 *   University Press, 2002: first-order upwind continuity and positivity limits.
 */
export function simulateFluidDomain(
  domain: IAutoMovieFluidDomain,
  step: number,
): IAutoMovieFluidState {
  const columns: number = domain.grid.columns;
  const rows: number = domain.grid.rows;
  const cells: number = columns * rows;
  const area: number = domain.grid.cellX * domain.grid.cellZ;
  const faceX: number = (columns + 1) * rows;
  const faceZ: number = columns * (rows + 1);
  const asked: number = Math.min(
    step > 0 ? Math.floor(step) : 0,
    domain.solver.maxSteps,
  );
  const depth = asked === 0 ? Array.from(domain.depth) : Float64Array.from(domain.depth);
  let initialVolume: number = 0;
  for (let cell: number = 0; cell < cells; ++cell)
    initialVolume += depth[cell]! * area;
  if (Array.isArray(depth))
    return {
      domain: domain.id,
      step: 0,
      time: 0,
      depth,
      velocityX: new Array<number>(faceX).fill(0),
      velocityZ: new Array<number>(faceZ).fill(0),
      volume: initialVolume,
      sourceVolume: 0,
      drainVolume: 0,
      outflowVolume: 0,
    };
  const replay: IFluidReplay = {
    step: 0,
    depth,
    volume: initialVolume,
    stationary: Infinity,
    velocityX: new Float64Array(faceX),
    velocityZ: new Float64Array(faceZ),
    sourceVolume: 0,
    drainVolume: 0,
    outflowVolume: 0,
  };
  let ticks: number = asked;
  if (asked > 0) {
    const reached: number = advanceFluidReplay(domain, replay, asked);
    if (reached < asked) {
      // An overflow leaves `replay` invalid; replay cleanly once up to `reached`.
      ticks = reached;
      replay.step = 0;
      replay.depth.set(domain.depth);
      replay.volume = initialVolume;
      replay.stationary = Infinity;
      replay.velocityX.fill(0);
      replay.velocityZ.fill(0);
      replay.sourceVolume = 0;
      replay.drainVolume = 0;
      replay.outflowVolume = 0;
      if (ticks > 0) advanceFluidReplay(domain, replay, ticks);
    }
  }
  return {
    domain: domain.id,
    step: ticks,
    time: ticks * domain.solver.fixedStepDuration,
    depth: Array.from(replay.depth),
    velocityX: Array.from(replay.velocityX),
    velocityZ: Array.from(replay.velocityZ),
    volume: replay.volume ?? initialVolume,
    sourceVolume: replay.sourceVolume,
    drainVolume: replay.drainVolume,
    outflowVolume: replay.outflowVolume,
  };
}
