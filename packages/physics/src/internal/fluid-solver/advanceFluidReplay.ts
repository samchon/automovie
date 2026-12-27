import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieFluidDomain } from "@automovie/interface";

import type { IFluidAxis } from "./IFluidAxis";
import type { IFluidReplay } from "./IFluidReplay";
import { active } from "./active";
import { pushFluidFaces } from "./pushFluidFaces";

/**
 * Advance a replay from its held step to `ticks` on the Arakawa C grid with
 * upwind continuity, a per-donor positivity limiter and explicit ledgers.
 *
 * @returns The last step whose state is finite. Below `ticks`, the one behind it
 *   overflowed, and the replay then holds no state until it is set anew.
 */
export function advanceFluidReplay(
  domain: IAutoMovieFluidDomain,
  replay: IFluidReplay,
  ticks: number,
): number {
  if (replay.step >= replay.stationary) {
    replay.step = ticks;
    return ticks;
  }
  const columns: number = domain.grid.columns;
  const rows: number = domain.grid.rows;
  const cells: number = columns * rows;
  const dx: number = domain.grid.cellX;
  const dz: number = domain.grid.cellZ;
  const area: number = dx * dz;
  // A cell volume cannot be advanced when the cell area underflows or overflows.
  if (area === 0 || AutoMovieGeometryMath.overflowsBinary64(area)) {
    const held = replay.step;
    replay.step = Infinity;
    return held;
  }
  const dt: number = domain.solver.fixedStepDuration;
  const bed = domain.bed;
  const strideX: number = columns + 1;

  const { depth, velocityX, velocityZ } = replay;
  const { fluxX, fluxZ, donorX, donorZ, sourceCell, drainCell, scale } = replay.work ??= {
    fluxX: new Float64Array(velocityX.length),
    fluxZ: new Float64Array(velocityZ.length),
    donorX: new Int32Array(velocityX.length),
    donorZ: new Int32Array(velocityZ.length),
    sourceCell: new Float64Array(cells),
    drainCell: new Float64Array(cells),
    scale: new Float64Array(cells),
  };
  const axes: readonly IFluidAxis[] = [
    {
      stepX: 1,
      stepZ: 0,
      width: dx,
      across: dz * dt,
      wallBefore: domain.boundaries.xMin === "wall",
      wallAfter: domain.boundaries.xMax === "wall",
      velocity: replay.velocityX,
      flux: fluxX,
      donor: donorX,
    },
    {
      stepX: 0,
      stepZ: 1,
      width: dz,
      across: dx * dt,
      wallBefore: domain.boundaries.zMin === "wall",
      wallAfter: domain.boundaries.zMax === "wall",
      velocity: replay.velocityZ,
      flux: fluxZ,
      donor: donorZ,
    },
  ];
  const from: number = replay.step;
  // A failed advance leaves Infinity, so the next seek starts from a kept state.
  replay.step = Infinity;

  for (let index: number = from; index < ticks; ++index) {
    const time: number = index * dt;

    // ---- momentum and upwind flux on the faces of both axes ---------------
    let unchanged: boolean = axes.every(
      (axis) => axis.wallBefore && axis.wallAfter,
    );
    for (const axis of axes) {
      axis.unchanged = unchanged;
      if (!pushFluidFaces(domain, depth, axis)) return index;
      unchanged = axis.unchanged;
    }

    // ---- declared sources and drains for this step ------------------------
    sourceCell.fill(0);
    drainCell.fill(0);
    const { sources, drains } = domain;
    unchanged &&= sources.length === 0 && drains.length === 0;
    for (const source of sources) {
      if (active(source.start, source.end, time) === false) continue;
      const idx: number = source.row * columns + source.column;
      const next: number = sourceCell[idx]! + source.flowRate * dt;
      // The sum of taps at this cell can overflow.
      if (AutoMovieGeometryMath.overflowsBinary64(next)) return index;
      sourceCell[idx] = next;
    }
    for (const drain of drains) {
      if (active(drain.start, drain.end, time) === false) continue;
      const cell: number = drain.row * columns + drain.column;
      if (bed[cell]! + depth[cell]! <= drain.sillLevel) continue;
      const next: number = drainCell[cell]! + drain.flowRate * dt;
      // The sum of drains at this cell can overflow.
      if (AutoMovieGeometryMath.overflowsBinary64(next)) return index;
      drainCell[cell] = next;
    }

    // ---- positivity limiter ----------------------------------------------
    for (let row: number = 0; row < rows; ++row) {
      const rowCell: number = row * columns;
      const rowFace: number = row * strideX;
      for (let column: number = 0; column < columns; ++column) {
        const cell: number = rowCell + column;
        const westFace: number = rowFace + column;
        const southFace: number = cell;
        let outgoing: number = drainCell[cell]!;
        const fxW: number = fluxX[westFace]!;
        const fxE: number = fluxX[westFace + 1]!;
        const fzS: number = fluxZ[southFace]!;
        const fzN: number = fluxZ[southFace + columns]!;
        if (fxW < 0) outgoing -= fxW;
        if (fxE > 0) outgoing += fxE;
        if (fzS < 0) outgoing -= fzS;
        if (fzN > 0) outgoing += fzN;
        const held: number = depth[cell]! * area;
        // Check the flux sum and cell volume for overflow before division.
        if (
          AutoMovieGeometryMath.overflowsBinary64(outgoing) ||
          AutoMovieGeometryMath.overflowsBinary64(held)
        )
          return index;
        const factor: number = outgoing > held ? held / outgoing : 1;
        scale[cell] = factor;
      }
    }
    for (let face: number = 0; face < fluxX.length; ++face) {
      const donor: number = donorX[face]!;
      if (donor >= 0) fluxX[face]! *= scale[donor]!;
    }
    for (let face: number = 0; face < fluxZ.length; ++face) {
      const donor: number = donorZ[face]!;
      if (donor >= 0) fluxZ[face]! *= scale[donor]!;
    }

    // ---- the volume ledger ------------------------------------------------
    let nextDrainVolume: number = replay.drainVolume;
    let nextSourceVolume: number = replay.sourceVolume;
    let nextOutflowVolume: number = replay.outflowVolume;
    for (let cell: number = 0; cell < cells; ++cell) {
      drainCell[cell]! *= scale[cell]!;
      nextDrainVolume += drainCell[cell]!;
      nextSourceVolume += sourceCell[cell]!;
      // Detect overflow of either cumulative ledger.
      if (
        AutoMovieGeometryMath.overflowsBinary64(nextDrainVolume) ||
        AutoMovieGeometryMath.overflowsBinary64(nextSourceVolume)
      )
        return index;
    }
    for (let row: number = 0; row < rows; ++row) {
      // A boundary face's donor is the ghost whenever the flow points inward,
      // and a ghost is dry, so a boundary flux is either zero or outward.
      nextOutflowVolume -= fluxX[row * strideX]!;
      nextOutflowVolume += fluxX[row * strideX + columns]!;
      // Outward boundary fluxes can overflow the accumulated outflow.
      if (AutoMovieGeometryMath.overflowsBinary64(nextOutflowVolume))
        return index;
    }
    for (let column: number = 0; column < columns; ++column) {
      nextOutflowVolume -= fluxZ[column]!;
      nextOutflowVolume += fluxZ[rows * columns + column]!;
      // The other two edges can overflow the same ledger.
      if (AutoMovieGeometryMath.overflowsBinary64(nextOutflowVolume))
        return index;
    }
    unchanged &&= Object.is(nextDrainVolume, replay.drainVolume) &&
      Object.is(nextSourceVolume, replay.sourceVolume) && Object.is(nextOutflowVolume, replay.outflowVolume);
    replay.drainVolume = nextDrainVolume;
    replay.sourceVolume = nextSourceVolume;
    replay.outflowVolume = nextOutflowVolume;

    // ---- continuity --------------------------------------------------------
    let totalVolume: number = 0;
    for (let row: number = 0; row < rows; ++row) {
      const rowCell: number = row * columns;
      const rowFace: number = row * strideX;
      for (let column: number = 0; column < columns; ++column) {
        const cell: number = rowCell + column;
        const westFace: number = rowFace + column;
        const southFace: number = cell;
        // Pair opposing fluxes per axis before combining them. This preserves
        // the same grouping under a mirrored face pair; it is not a guarantee
        // that arbitrary rounded inputs or the whole solve remain symmetric.
        const netX: number = fluxX[westFace]! - fluxX[westFace + 1]!;
        const netZ: number = fluxZ[southFace]! - fluxZ[southFace + columns]!;
        // Overflow in the net inflow must stop the step before updating the depth.
        if (
          AutoMovieGeometryMath.overflowsBinary64(netX) ||
          AutoMovieGeometryMath.overflowsBinary64(netZ)
        )
          return index;
        const net: number = netX +
          netZ +
          (sourceCell[cell]! -
          drainCell[cell]!);
        const updated: number = (depth[cell]! * area + net) / area;
        // The volume update or conversion to depth can overflow.
        if (AutoMovieGeometryMath.overflowsBinary64(updated)) return index;
        const nextDepth: number = updated > 0 ? updated : 0;
        totalVolume += nextDepth * area;
        // The sum across cells can overflow even when each depth fits.
        if (AutoMovieGeometryMath.overflowsBinary64(totalVolume)) return index;
        unchanged &&= Object.is(nextDepth, depth[cell]);
        depth[cell] = nextDepth;
      }
    }
    replay.volume = totalVolume;
    // With no forcing the same carried state gives the same next state. Every work
    // array is overwritten before it is read, and only sources and drains read time.
    if (unchanged) {
      replay.stationary = index;
      break;
    }
  }
  replay.step = ticks;
  return ticks;
}
