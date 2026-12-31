import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieFluidDomain } from "@automovie/interface";

import type { IFluidAxis } from "./IFluidAxis";
import type { IFluidReplay } from "./IFluidReplay";
import { active } from "./active";
import { pushFluidFace } from "./pushFluidFace";
import { pushFluidFaces } from "./pushFluidFaces";

/**
 * Advance a replay from its held step to `ticks` on the Arakawa C grid with
 * upwind continuity, a per-donor positivity limiter and explicit ledgers.
 *
 * Tracks the active wet-cell and nonzero-velocity frontier so a localized
 * puddle visits only wet cells and their incident faces, and skips idle ticks
 * once forcing ends or before the next scheduled source/drain begins.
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
    const held: number = replay.step;
    replay.step = Infinity;
    return held;
  }
  const dt: number = domain.solver.fixedStepDuration;
  const dry: number = domain.solver.dryDepth;
  const damping: number = 1 + dt * domain.solver.drag;
  const pull: number = dt * domain.solver.gravity;
  const bed: readonly number[] = domain.bed;
  const solid: readonly boolean[] = domain.solid;
  const strideX: number = columns + 1;

  const { depth, velocityX, velocityZ } = replay;
  replay.work ??= {
    fluxX: new Float64Array(velocityX.length),
    fluxZ: new Float64Array(velocityZ.length),
    donorX: new Int32Array(velocityX.length),
    donorZ: new Int32Array(velocityZ.length),
    sourceCell: new Float64Array(cells),
    drainCell: new Float64Array(cells),
    scale: new Float64Array(cells),
    activeCells: new Int32Array(cells),
    touchedCells: new Int32Array(cells),
    touchedX: new Int32Array(velocityX.length),
    touchedZ: new Int32Array(velocityZ.length),
    dirtySource: new Int32Array(cells),
    dirtyDrain: new Int32Array(cells),
    cellStamp: new Uint32Array(cells),
    xFaceStamp: new Uint32Array(velocityX.length),
    zFaceStamp: new Uint32Array(velocityZ.length),
    sourceStamp: new Uint32Array(cells),
    drainStamp: new Uint32Array(cells),
    activeCount: 0,
    workStep: -1,
    stamp: 0,
  };
  const work = replay.work;
  const {
    fluxX,
    fluxZ,
    donorX,
    donorZ,
    sourceCell,
    drainCell,
    scale,
    activeCells,
    touchedCells,
    touchedX,
    touchedZ,
    dirtySource,
    dirtyDrain,
    cellStamp,
    xFaceStamp,
    zFaceStamp,
    sourceStamp,
    drainStamp,
  } = work;

  const axisX: IFluidAxis = {
    stepX: 1,
    stepZ: 0,
    width: dx,
    across: dz * dt,
    wallBefore: domain.boundaries.xMin === "wall",
    wallAfter: domain.boundaries.xMax === "wall",
    velocity: velocityX,
    flux: fluxX,
    donor: donorX,
  };
  const axisZ: IFluidAxis = {
    stepX: 0,
    stepZ: 1,
    width: dz,
    across: dx * dt,
    wallBefore: domain.boundaries.zMin === "wall",
    wallAfter: domain.boundaries.zMax === "wall",
    velocity: velocityZ,
    flux: fluxZ,
    donor: donorZ,
  };
  const allWalled: boolean =
    axisX.wallBefore && axisX.wallAfter && axisZ.wallBefore && axisZ.wallAfter;

  const from: number = replay.step;
  // Seed the active wet/moving cell list whenever starting fresh or after a checkpoint load.
  if (work.workStep !== from) {
    sourceCell.fill(0);
    drainCell.fill(0);
    fluxX.fill(0);
    fluxZ.fill(0);
    donorX.fill(-1);
    donorZ.fill(-1);
    let count: number = 0;
    for (let row: number = 0; row < rows; ++row) {
      const rowCell: number = row * columns;
      const rowFace: number = row * strideX;
      for (let column: number = 0; column < columns; ++column) {
        const cell: number = rowCell + column;
        const westFace: number = rowFace + column;
        if (
          depth[cell]! > 0 ||
          (velocityX[westFace]!) !== 0 ||
          (velocityX[westFace + 1]!) !== 0 ||
          (velocityZ[cell]!) !== 0 ||
          (velocityZ[cell + columns]!) !== 0
        )
          activeCells[count++] = cell;
      }
    }
    work.activeCount = count;
    work.workStep = from;
  }

  // A failed advance leaves Infinity, so the next seek starts from a kept state.
  replay.step = Infinity;

  for (let index: number = from; index < ticks; ++index) {
    const time: number = index * dt;
    const sparse: boolean = work.activeCount * 4 < cells;

    if (sparse) {
      if (work.stamp >= 0x7fff_fff0) {
        cellStamp.fill(0);
        xFaceStamp.fill(0);
        zFaceStamp.fill(0);
        sourceStamp.fill(0);
        drainStamp.fill(0);
        work.stamp = 0;
      }
      const stamp: number = ++work.stamp;

      // ---- momentum and upwind flux on faces incident to active cells -----
      axisX.unchanged = allWalled;
      axisZ.unchanged = allWalled;
      let touchedXCount: number = 0;
      let touchedZCount: number = 0;
      let workCount: number = 0;
      for (let i: number = 0; i < work.activeCount; ++i) {
        const cell: number = activeCells[i]!;
        if (cellStamp[cell] === stamp) continue;
        cellStamp[cell] = stamp;
        touchedCells[workCount++] = cell;
        const row: number = (cell / columns) | 0;
        const column: number = cell - row * columns;
        const westFace: number = row * strideX + column;
        if (xFaceStamp[westFace] !== stamp) {
          xFaceStamp[westFace] = stamp;
          touchedX[touchedXCount++] = westFace;
          if (
            !pushFluidFace(
              columns,
              rows,
              dry,
              damping,
              pull,
              bed,
              solid,
              depth,
              axisX,
              row,
              column,
            )
          ) {
            work.workStep = -1;
            return index;
          }
        }
        const eastFace: number = westFace + 1;
        if (xFaceStamp[eastFace] !== stamp) {
          xFaceStamp[eastFace] = stamp;
          touchedX[touchedXCount++] = eastFace;
          if (
            !pushFluidFace(
              columns,
              rows,
              dry,
              damping,
              pull,
              bed,
              solid,
              depth,
              axisX,
              row,
              column + 1,
            )
          ) {
            work.workStep = -1;
            return index;
          }
        }
        if (zFaceStamp[cell] !== stamp) {
          zFaceStamp[cell] = stamp;
          touchedZ[touchedZCount++] = cell;
          if (
            !pushFluidFace(
              columns,
              rows,
              dry,
              damping,
              pull,
              bed,
              solid,
              depth,
              axisZ,
              row,
              column,
            )
          ) {
            work.workStep = -1;
            return index;
          }
        }
        const northFace: number = cell + columns;
        if (zFaceStamp[northFace] !== stamp) {
          zFaceStamp[northFace] = stamp;
          touchedZ[touchedZCount++] = northFace;
          if (
            !pushFluidFace(
              columns,
              rows,
              dry,
              damping,
              pull,
              bed,
              solid,
              depth,
              axisZ,
              row + 1,
              column,
            )
          ) {
            work.workStep = -1;
            return index;
          }
        }
      }
      let unchanged: boolean = axisX.unchanged && axisZ.unchanged;

      // ---- declared sources and drains for this step ----------------------
      const { sources, drains } = domain;
      let anyActive: boolean = false;
      let nextStart: number = Infinity;
      let dirtySourceCount: number = 0;
      let dirtyDrainCount: number = 0;
      for (const source of sources) {
        if (!active(source.start, source.end, time)) {
          if (source.start > time && source.start < nextStart)
            nextStart = source.start;
          continue;
        }
        anyActive = true;
        const idx: number = source.row * columns + source.column;
        const next: number = sourceCell[idx]! + source.flowRate * dt;
        // The sum of taps at this cell can overflow.
        if (AutoMovieGeometryMath.overflowsBinary64(next)) {
          work.workStep = -1;
          return index;
        }
        sourceCell[idx] = next;
        if (sourceStamp[idx] !== stamp) {
          sourceStamp[idx] = stamp;
          dirtySource[dirtySourceCount++] = idx;
        }
        if (cellStamp[idx] !== stamp) {
          cellStamp[idx] = stamp;
          touchedCells[workCount++] = idx;
        }
      }
      for (const drain of drains) {
        if (!active(drain.start, drain.end, time)) {
          if (drain.start > time && drain.start < nextStart)
            nextStart = drain.start;
          continue;
        }
        anyActive = true;
        const cell: number = drain.row * columns + drain.column;
        if (bed[cell]! + depth[cell]! <= drain.sillLevel) continue;
        const next: number = drainCell[cell]! + drain.flowRate * dt;
        // The sum of drains at this cell can overflow.
        if (AutoMovieGeometryMath.overflowsBinary64(next)) {
          work.workStep = -1;
          return index;
        }
        drainCell[cell] = next;
        if (drainStamp[cell] !== stamp) {
          drainStamp[cell] = stamp;
          dirtyDrain[dirtyDrainCount++] = cell;
        }
        if (cellStamp[cell] !== stamp) {
          cellStamp[cell] = stamp;
          touchedCells[workCount++] = cell;
        }
      }
      unchanged &&= !anyActive;

      // ---- positivity limiter (active cells only) -------------------------
      for (let i: number = 0; i < workCount; ++i) {
        const cell: number = touchedCells[i]!;
        const row: number = (cell / columns) | 0;
        const column: number = cell - row * columns;
        const westFace: number = row * strideX + column;
        let outgoing: number = drainCell[cell]!;
        const fxW: number = fluxX[westFace]!;
        const fxE: number = fluxX[westFace + 1]!;
        const fzS: number = fluxZ[cell]!;
        const fzN: number = fluxZ[cell + columns]!;
        if (fxW < 0) outgoing -= fxW;
        if (fxE > 0) outgoing += fxE;
        if (fzS < 0) outgoing -= fzS;
        if (fzN > 0) outgoing += fzN;
        const held: number = depth[cell]! * area;
        if (
          AutoMovieGeometryMath.overflowsBinary64(outgoing) ||
          AutoMovieGeometryMath.overflowsBinary64(held)
        ) {
          work.workStep = -1;
          return index;
        }
        scale[cell] = outgoing > held ? held / outgoing : 1;
      }
      for (let i: number = 0; i < touchedXCount; ++i) {
        const face: number = touchedX[i]!;
        const donor: number = donorX[face]!;
        if (donor >= 0 && cellStamp[donor] === stamp) fluxX[face]! *= scale[donor]!;
      }
      for (let i: number = 0; i < touchedZCount; ++i) {
        const face: number = touchedZ[i]!;
        const donor: number = donorZ[face]!;
        if (donor >= 0 && cellStamp[donor] === stamp) fluxZ[face]! *= scale[donor]!;
      }

      // ---- volume ledger (dirty sources/drains + touched boundaries) ------
      let nextDrainVolume: number = replay.drainVolume;
      let nextSourceVolume: number = replay.sourceVolume;
      let nextOutflowVolume: number = replay.outflowVolume;
      if (dirtyDrainCount > 1) sortRange(dirtyDrain, dirtyDrainCount);
      for (let i: number = 0; i < dirtyDrainCount; ++i) {
        const cell: number = dirtyDrain[i]!;
        drainCell[cell]! *= scale[cell]!;
        nextDrainVolume += drainCell[cell]!;
        if (AutoMovieGeometryMath.overflowsBinary64(nextDrainVolume)) {
          work.workStep = -1;
          return index;
        }
      }
      if (dirtySourceCount > 1) sortRange(dirtySource, dirtySourceCount);
      for (let i: number = 0; i < dirtySourceCount; ++i) {
        const cell: number = dirtySource[i]!;
        nextSourceVolume += sourceCell[cell]!;
        if (AutoMovieGeometryMath.overflowsBinary64(nextSourceVolume)) {
          work.workStep = -1;
          return index;
        }
      }
      for (let i: number = 0; i < touchedXCount; ++i) {
        const face: number = touchedX[i]!;
        const col: number = face % strideX;
        if (col === 0) {
          nextOutflowVolume -= fluxX[face]!;
          if (AutoMovieGeometryMath.overflowsBinary64(nextOutflowVolume)) {
            work.workStep = -1;
            return index;
          }
        } else if (col === columns) {
          nextOutflowVolume += fluxX[face]!;
          if (AutoMovieGeometryMath.overflowsBinary64(nextOutflowVolume)) {
            work.workStep = -1;
            return index;
          }
        }
      }
      for (let i: number = 0; i < touchedZCount; ++i) {
        const face: number = touchedZ[i]!;
        if (face < columns) {
          nextOutflowVolume -= fluxZ[face]!;
          if (AutoMovieGeometryMath.overflowsBinary64(nextOutflowVolume)) {
            work.workStep = -1;
            return index;
          }
        } else if (face >= cells) {
          nextOutflowVolume += fluxZ[face]!;
          if (AutoMovieGeometryMath.overflowsBinary64(nextOutflowVolume)) {
            work.workStep = -1;
            return index;
          }
        }
      }
      unchanged &&=
        Object.is(nextDrainVolume, replay.drainVolume) &&
        Object.is(nextSourceVolume, replay.sourceVolume) &&
        Object.is(nextOutflowVolume, replay.outflowVolume);
      replay.drainVolume = nextDrainVolume;
      replay.sourceVolume = nextSourceVolume;
      replay.outflowVolume = nextOutflowVolume;

      // ---- continuity (active cells + cells receiving nonzero flux) -------
      let touchedCount: number = workCount;
      for (let i: number = 0; i < touchedXCount; ++i) {
        const face: number = touchedX[i]!;
        if (fluxX[face] === 0) continue;
        const row: number = (face / strideX) | 0;
        const col: number = face - row * strideX;
        if (col > 0) {
          const left: number = row * columns + col - 1;
          if (cellStamp[left] !== stamp) {
            cellStamp[left] = stamp;
            touchedCells[touchedCount++] = left;
          }
        }
        if (col < columns) {
          const right: number = row * columns + col;
          if (cellStamp[right] !== stamp) {
            cellStamp[right] = stamp;
            touchedCells[touchedCount++] = right;
          }
        }
      }
      for (let i: number = 0; i < touchedZCount; ++i) {
        const face: number = touchedZ[i]!;
        if (fluxZ[face] === 0) continue;
        if (face >= columns) {
          const south: number = face - columns;
          if (cellStamp[south] !== stamp) {
            cellStamp[south] = stamp;
            touchedCells[touchedCount++] = south;
          }
        }
        if (face < cells) {
          if (cellStamp[face] !== stamp) {
            cellStamp[face] = stamp;
            touchedCells[touchedCount++] = face;
          }
        }
      }
      if (touchedCount > 1) sortRange(touchedCells, touchedCount);

      let totalVolume: number = 0;
      let nextActiveCount: number = 0;
      for (let i: number = 0; i < touchedCount; ++i) {
        const cell: number = touchedCells[i]!;
        const row: number = (cell / columns) | 0;
        const column: number = cell - row * columns;
        const westFace: number = row * strideX + column;
        const netX: number = fluxX[westFace]! - fluxX[westFace + 1]!;
        const netZ: number = fluxZ[cell]! - fluxZ[cell + columns]!;
        if (
          AutoMovieGeometryMath.overflowsBinary64(netX) ||
          AutoMovieGeometryMath.overflowsBinary64(netZ)
        ) {
          work.workStep = -1;
          return index;
        }
        const net: number = netX + netZ + (sourceCell[cell]! - drainCell[cell]!);
        const updated: number = (depth[cell]! * area + net) / area;
        if (AutoMovieGeometryMath.overflowsBinary64(updated)) {
          work.workStep = -1;
          return index;
        }
        const nextDepth: number = updated > 0 ? updated : 0;
        totalVolume += nextDepth * area;
        if (AutoMovieGeometryMath.overflowsBinary64(totalVolume)) {
          work.workStep = -1;
          return index;
        }
        unchanged &&= Object.is(nextDepth, depth[cell]);
        depth[cell] = nextDepth;
        if (
          nextDepth > 0 ||
          (velocityX[westFace]!) !== 0 ||
          (velocityX[westFace + 1]!) !== 0 ||
          (velocityZ[cell]!) !== 0 ||
          (velocityZ[cell + columns]!) !== 0
        )
          activeCells[nextActiveCount++] = cell;
      }
      for (let i: number = 0; i < dirtySourceCount; ++i)
        sourceCell[dirtySource[i]!] = 0;
      for (let i: number = 0; i < dirtyDrainCount; ++i)
        drainCell[dirtyDrain[i]!] = 0;
      work.activeCount = nextActiveCount;
      work.workStep = index + 1;
      replay.volume = totalVolume;

      if (unchanged) {
        if (nextStart === Infinity) {
          replay.stationary = index;
          break;
        }
        const wake: number = nextEventTick(index, nextStart, dt);
        if (wake >= ticks) {
          work.workStep = ticks;
          break;
        }
        index = wake - 1;
        work.workStep = wake;
        continue;
      }
      continue;
    }

    // ---- dense path (when >= 25% of grid cells are active) ----------------
    work.workStep = -1;
    let unchanged: boolean = allWalled;
    axisX.unchanged = unchanged;
    if (!pushFluidFaces(domain, depth, axisX)) return index;
    axisZ.unchanged = axisX.unchanged;
    if (!pushFluidFaces(domain, depth, axisZ)) return index;
    unchanged = axisZ.unchanged;

    sourceCell.fill(0);
    drainCell.fill(0);
    const { sources, drains } = domain;
    let anyActive: boolean = false;
    let nextStart: number = Infinity;
    for (const source of sources) {
      if (!active(source.start, source.end, time)) {
        if (source.start > time && source.start < nextStart)
          nextStart = source.start;
        continue;
      }
      anyActive = true;
      const idx: number = source.row * columns + source.column;
      const next: number = sourceCell[idx]! + source.flowRate * dt;
      if (AutoMovieGeometryMath.overflowsBinary64(next)) return index;
      sourceCell[idx] = next;
    }
    for (const drain of drains) {
      if (!active(drain.start, drain.end, time)) {
        if (drain.start > time && drain.start < nextStart)
          nextStart = drain.start;
        continue;
      }
      anyActive = true;
      const cell: number = drain.row * columns + drain.column;
      if (bed[cell]! + depth[cell]! <= drain.sillLevel) continue;
      const next: number = drainCell[cell]! + drain.flowRate * dt;
      if (AutoMovieGeometryMath.overflowsBinary64(next)) return index;
      drainCell[cell] = next;
    }
    unchanged &&= !anyActive;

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
        if (
          AutoMovieGeometryMath.overflowsBinary64(outgoing) ||
          AutoMovieGeometryMath.overflowsBinary64(held)
        )
          return index;
        scale[cell] = outgoing > held ? held / outgoing : 1;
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

    let nextDrainVolume: number = replay.drainVolume;
    let nextSourceVolume: number = replay.sourceVolume;
    let nextOutflowVolume: number = replay.outflowVolume;
    for (let cell: number = 0; cell < cells; ++cell) {
      drainCell[cell]! *= scale[cell]!;
      nextDrainVolume += drainCell[cell]!;
      nextSourceVolume += sourceCell[cell]!;
      if (
        AutoMovieGeometryMath.overflowsBinary64(nextDrainVolume) ||
        AutoMovieGeometryMath.overflowsBinary64(nextSourceVolume)
      )
        return index;
    }
    for (let row: number = 0; row < rows; ++row) {
      nextOutflowVolume -= fluxX[row * strideX]!;
      nextOutflowVolume += fluxX[row * strideX + columns]!;
      if (AutoMovieGeometryMath.overflowsBinary64(nextOutflowVolume))
        return index;
    }
    for (let column: number = 0; column < columns; ++column) {
      nextOutflowVolume -= fluxZ[column]!;
      nextOutflowVolume += fluxZ[rows * columns + column]!;
      if (AutoMovieGeometryMath.overflowsBinary64(nextOutflowVolume))
        return index;
    }
    unchanged &&=
      Object.is(nextDrainVolume, replay.drainVolume) &&
      Object.is(nextSourceVolume, replay.sourceVolume) &&
      Object.is(nextOutflowVolume, replay.outflowVolume);
    replay.drainVolume = nextDrainVolume;
    replay.sourceVolume = nextSourceVolume;
    replay.outflowVolume = nextOutflowVolume;

    let totalVolume: number = 0;
    let nextActiveCount: number = 0;
    for (let row: number = 0; row < rows; ++row) {
      const rowCell: number = row * columns;
      const rowFace: number = row * strideX;
      for (let column: number = 0; column < columns; ++column) {
        const cell: number = rowCell + column;
        const westFace: number = rowFace + column;
        const southFace: number = cell;
        const netX: number = fluxX[westFace]! - fluxX[westFace + 1]!;
        const netZ: number = fluxZ[southFace]! - fluxZ[southFace + columns]!;
        if (
          AutoMovieGeometryMath.overflowsBinary64(netX) ||
          AutoMovieGeometryMath.overflowsBinary64(netZ)
        )
          return index;
        const net: number = netX + netZ + (sourceCell[cell]! - drainCell[cell]!);
        const updated: number = (depth[cell]! * area + net) / area;
        if (AutoMovieGeometryMath.overflowsBinary64(updated)) return index;
        const nextDepth: number = updated > 0 ? updated : 0;
        totalVolume += nextDepth * area;
        if (AutoMovieGeometryMath.overflowsBinary64(totalVolume)) return index;
        unchanged &&= Object.is(nextDepth, depth[cell]);
        depth[cell] = nextDepth;
        if (
          nextDepth > 0 ||
          (velocityX[westFace]!) !== 0 ||
          (velocityX[westFace + 1]!) !== 0 ||
          (velocityZ[southFace]!) !== 0 ||
          (velocityZ[southFace + columns]!) !== 0
        )
          activeCells[nextActiveCount++] = cell;
      }
    }
    work.activeCount = nextActiveCount;
    sourceCell.fill(0);
    drainCell.fill(0);
    work.workStep = index + 1;
    replay.volume = totalVolume;
    if (unchanged) {
      if (nextStart === Infinity) {
        replay.stationary = index;
        break;
      }
      const wake: number = nextEventTick(index, nextStart, dt);
      if (wake >= ticks) {
        work.workStep = ticks;
        break;
      }
      index = wake - 1;
      work.workStep = wake;
    }
  }
  replay.step = ticks;
  return ticks;
}

/** First integer tick `> index` whose start time reaches `nextStart`. */
function nextEventTick(index: number, nextStart: number, dt: number): number {
  let wake: number = Math.max(index + 1, Math.ceil(nextStart / dt));
  while (wake > index + 1 && (wake - 1) * dt >= nextStart) --wake;
  while (wake * dt < nextStart) ++wake;
  return wake;
}

/** Sort the leading `count` indices in ascending order in place. */
function sortRange(values: Int32Array, count: number): void {
  if (count <= 32) {
    for (let i: number = 1; i < count; ++i) {
      const value: number = values[i]!;
      let j: number = i - 1;
      while (j >= 0 && values[j]! > value) {
        values[j + 1] = values[j]!;
        --j;
      }
      values[j + 1] = value;
    }
    return;
  }
  values.subarray(0, count).sort();
}
