import type { IAutoMovieFluidDomain } from "@automovie/interface";

import type { IFluidReplay } from "./IFluidReplay";
import { active } from "./active";
import { overflowedState } from "./overflowedState";

/**
 * Advance a replay from its held step to `ticks` on the Arakawa C grid with
 * upwind continuity, a per-donor positivity limiter and explicit ledgers.
 */
export function advanceFluidReplay(
  domain: IAutoMovieFluidDomain,
  replay: IFluidReplay,
  ticks: number,
): void {
  const columns: number = domain.grid.columns;
  const rows: number = domain.grid.rows;
  const cells: number = columns * rows;
  const dx: number = domain.grid.cellX;
  const dz: number = domain.grid.cellZ;
  const area: number = dx * dz;
  const dt: number = domain.solver.fixedStepDuration;
  const gravity: number = domain.solver.gravity;
  const dry: number = domain.solver.dryDepth;
  const damping: number = 1 + dt * domain.solver.drag;
  const dtGravity: number = dt * gravity;
  const dzDt: number = dz * dt;
  const dxDt: number = dx * dt;
  const bed = domain.bed;
  const solid = domain.solid;
  const xMinWall: boolean = domain.boundaries.xMin === "wall";
  const xMaxWall: boolean = domain.boundaries.xMax === "wall";
  const zMinWall: boolean = domain.boundaries.zMin === "wall";
  const zMaxWall: boolean = domain.boundaries.zMax === "wall";
  const strideX: number = columns + 1;

  const {
    depth,
    velocityX,
    velocityZ,
    fluxX,
    fluxZ,
    donorX,
    donorZ,
    sourceCell,
    drainCell,
    scale,
  } = replay;
  const from: number = replay.step;
  // A failed advance leaves Infinity, so the next read replays from zero.
  replay.step = Infinity;

  for (let index: number = from; index < ticks; ++index) {
    const time: number = index * dt;

    // ---- momentum and upwind flux on the x faces --------------------------
    for (let row: number = 0; row < rows; ++row) {
      const rowCell: number = row * columns;
      const rowFace: number = row * strideX;
      for (let column: number = 0; column <= columns; ++column) {
        const face: number = rowFace + column;
        const left: number = column > 0 ? rowCell + column - 1 : -1;
        const right: number = column < columns ? rowCell + column : -1;
        let speed: number = 0;
        // An `open` edge is a permanently dry ghost cell at the interior
        // cell's own bed: water spills off the rim, nothing seeps back.
        if (
          !(
            (left < 0 && xMinWall) ||
            (right < 0 && xMaxWall) ||
            (left >= 0 && solid[left] === true) ||
            (right >= 0 && solid[right] === true)
          )
        ) {
          const depthBefore: number = left >= 0 ? depth[left] : 0;
          const depthAfter: number = right >= 0 ? depth[right] : 0;
          const etaBefore: number = (left >= 0 ? bed[left] : bed[right]) +
            depthBefore;
          const etaAfter: number = (right >= 0 ? bed[right] : bed[left]) +
            depthAfter;
          if (
            (depthBefore > dry || etaAfter > etaBefore) &&
            (depthAfter > dry || etaBefore > etaAfter)
          )
            speed =
              (velocityX[face] -
              (dtGravity *
              (etaAfter -
              etaBefore)) / dx) / damping;
        }
        if (Math.abs(speed) === Infinity)
          throw overflowedState(domain.id, index + 1);
        velocityX[face] = speed;
        const donor: number = speed > 0 ? left : speed < 0 ? right : -1;
        donorX[face] = donor;
        fluxX[face] = donor >= 0 ? speed * depth[donor] * dzDt : 0;
      }
    }

    // ---- momentum and upwind flux on the z faces --------------------------
    for (let row: number = 0; row <= rows; ++row) {
      const rowFace: number = row * columns;
      const backRow: number = (row - 1) * columns;
      for (let column: number = 0; column < columns; ++column) {
        const face: number = rowFace + column;
        const back: number = row > 0 ? backRow + column : -1;
        const front: number = row < rows ? rowFace + column : -1;
        let speed: number = 0;
        if (
          !(
            (back < 0 && zMinWall) ||
            (front < 0 && zMaxWall) ||
            (back >= 0 && solid[back] === true) ||
            (front >= 0 && solid[front] === true)
          )
        ) {
          const depthBefore: number = back >= 0 ? depth[back] : 0;
          const depthAfter: number = front >= 0 ? depth[front] : 0;
          const etaBefore: number = (back >= 0 ? bed[back] : bed[front]) +
            depthBefore;
          const etaAfter: number = (front >= 0 ? bed[front] : bed[back]) +
            depthAfter;
          if (
            (depthBefore > dry || etaAfter > etaBefore) &&
            (depthAfter > dry || etaBefore > etaAfter)
          )
            speed =
              (velocityZ[face] -
              (dtGravity *
              (etaAfter -
              etaBefore)) / dz) / damping;
        }
        if (Math.abs(speed) === Infinity)
          throw overflowedState(domain.id, index + 1);
        velocityZ[face] = speed;
        const donor: number = speed > 0 ? back : speed < 0 ? front : -1;
        donorZ[face] = donor;
        fluxZ[face] = donor >= 0 ? speed * depth[donor] * dxDt : 0;
      }
    }

    // ---- declared sources and drains for this step ------------------------
    sourceCell.fill(0);
    drainCell.fill(0);
    for (const source of domain.sources) {
      if (active(source.start, source.end, time) === false) continue;
      sourceCell[source.row * columns + source.column] += source.flowRate * dt;
    }
    for (const drain of domain.drains) {
      if (active(drain.start, drain.end, time) === false) continue;
      const cell: number = drain.row * columns + drain.column;
      if (bed[cell] + depth[cell] <= drain.sillLevel) continue;
      drainCell[cell] += drain.flowRate * dt;
    }

    // ---- positivity limiter ----------------------------------------------
    for (let row: number = 0; row < rows; ++row) {
      const rowCell: number = row * columns;
      const rowFace: number = row * strideX;
      for (let column: number = 0; column < columns; ++column) {
        const cell: number = rowCell + column;
        const westFace: number = rowFace + column;
        const southFace: number = cell;
        let outgoing: number = drainCell[cell];
        const fxW: number = fluxX[westFace];
        const fxE: number = fluxX[westFace + 1];
        const fzS: number = fluxZ[southFace];
        const fzN: number = fluxZ[southFace + columns];
        if (fxW < 0) outgoing -= fxW;
        if (fxE > 0) outgoing += fxE;
        if (fzS < 0) outgoing -= fzS;
        if (fzN > 0) outgoing += fzN;
        const held: number = depth[cell] * area;
        scale[cell] = outgoing > held ? held / outgoing : 1;
      }
    }
    for (let face: number = 0; face < fluxX.length; ++face) {
      const donor: number = donorX[face];
      if (donor >= 0) fluxX[face] *= scale[donor];
    }
    for (let face: number = 0; face < fluxZ.length; ++face) {
      const donor: number = donorZ[face];
      if (donor >= 0) fluxZ[face] *= scale[donor];
    }

    // ---- the volume ledger ------------------------------------------------
    for (let cell: number = 0; cell < cells; ++cell) {
      drainCell[cell] *= scale[cell];
      replay.drainVolume += drainCell[cell];
      replay.sourceVolume += sourceCell[cell];
    }
    for (let row: number = 0; row < rows; ++row) {
      // A boundary face's donor is the ghost whenever the flow points inward,
      // and a ghost is dry, so a boundary flux is either zero or outward.
      replay.outflowVolume -= fluxX[row * strideX];
      replay.outflowVolume += fluxX[row * strideX + columns];
    }
    for (let column: number = 0; column < columns; ++column) {
      replay.outflowVolume -= fluxZ[column];
      replay.outflowVolume += fluxZ[rows * columns + column];
    }

    // ---- continuity --------------------------------------------------------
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
        const netX: number = fluxX[westFace] - fluxX[westFace + 1];
        const netZ: number = fluxZ[southFace] - fluxZ[southFace + columns];
        const net: number = netX + netZ + (sourceCell[cell] - drainCell[cell]);
        const updated: number = (depth[cell] * area + net) / area;
        if (Math.abs(updated) === Infinity)
          throw overflowedState(domain.id, index + 1);
        depth[cell] = updated > 0 ? updated : 0;
      }
    }
  }
  replay.step = ticks;
}
