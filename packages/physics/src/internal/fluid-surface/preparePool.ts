import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryViolationCollector,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieFluidDomain,
  IAutoMovieFluidSpray,
  IAutoMovieFluidSurface,
  IAutoMovieMotionMoved,
  IAutoMovieResult,
  IAutoMovieVector3,
  IAutoMovieWaterSurfaceGerstner,
  IAutoMovieWaterSurfaceSea,
} from "@automovie/interface";

import { FLUID_MAX_CELLS } from "../fluid-limits/FLUID_MAX_CELLS";
import { simulateFluidDomain } from "../fluid-solver/simulateFluidDomain";
import { integer } from "../fluid-validation/integer";
import { positive } from "../fluid-validation/positive";
import { validateFluidDomain } from "../fluid-validation/validateFluidDomain";
import { prepareFluidSurfaceGeometry } from "./prepareFluidSurfaceGeometry";

/**
 * Prepare a closed rectangular pool centred at the supplied world waterline.
 * Columns and rows are minimum counts. A wave declaration additionally bounds
 * spacing by its shortest wavelength divided by the requested cells per wave.
 * The returned mesh topology is shared and must be treated as immutable.
 * Read ocean fields at vertices and hull-relative wake elevations at cell centres.
 */
export function preparePool(input: {
  id: string;
  center: Point;
  width: number;
  length: number;
  columns: number;
  rows: number;
  depth: number;
  fixedStepDuration: number;
  end: number;
  spray?: Omit<IAutoMovieFluidSpray, "column" | "row">;
  waves?: { field: IAutoMovieWaterSurfaceGerstner | IAutoMovieWaterSurfaceSea; cellsPerWave: number };
}): Result<IPool> {
  const { id, center, width, length, depth, fixedStepDuration, end, waves, spray } = input;
  let { columns, rows } = input;
  const out = new AutoMovieGeometryViolationCollector();
  integer(out, "$input.columns", "columns", columns, 1, FLUID_MAX_CELLS);
  integer(out, "$input.rows", "rows", rows, 1, FLUID_MAX_CELLS);
  for (
    const name of
    ["width", "length", "depth", "fixedStepDuration", "end"] as const
  )
    positive(out, "$input." + name, name, input[name]);
  const origin = {
    x: center.x - width / 2,
    y: center.y - depth,
    z: center.z - length / 2,
  };
  if (
    ![origin.x, origin.y, origin.z, origin.x + width, origin.z + length].every(Number.isFinite)
  )
    out.push("range", "$input.center", "The footprint needs finite world coordinates.", center);
  if (waves) {
    const { field, cellsPerWave } = waves;
    const shortest = field.type === "sea"
      ? field.shortest
      : field.waves.reduce((low, wave) => Math.min(low, wave.length), Infinity);
    positive(out, "$input.waves.field", "shortest wavelength", shortest);
    positive(out, "$input.waves.cellsPerWave", "cells per wave", cellsPerWave);
    const spacing = shortest / cellsPerWave;
    columns = Math.max(columns, Math.ceil(width / spacing));
    rows = Math.max(rows, Math.ceil(length / spacing));
  }
  const size = columns * rows;
  integer(out, "$input.grid", "pool cells", size, 1, FLUID_MAX_CELLS);
  const admission = out.toValidation();
  if (!admission.success) return admission;
  const cellX = width / columns;
  const cellZ = length / rows;
  const domain: IAutoMovieFluidDomain = {
    id,
    version: 1,
    units: "meter",
    grid: { columns, rows, origin, cellX, cellZ },
    solver: {
      fixedStepDuration,
      gravity: AutoMovieGeometryGravity.STANDARD,
      drag: 0,
      dryDepth: 0,
      referenceDepth: depth,
      maxSteps: Math.ceil(end / fixedStepDuration),
    },
    boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
    bed: new Array<number>(size).fill(0),
    depth: new Array<number>(size).fill(depth),
    solid: new Array<boolean>(size).fill(false),
    drains: [],
    sources: [],
    sprays: spray
      ? [
          {
            ...spray,
            column: Math.floor(columns / 2),
            row: Math.floor(rows / 2),
          },
        ]
      : [],
  };
  const validation = validateFluidDomain({ domain });
  if (!validation.success) return validation;
  const initial = simulateFluidDomain(domain, 0);
  const sample = prepareFluidSurfaceGeometry(domain);
  const rest = sample(initial);
  const bounds = rest.bounds!;
  const level = center.y;

  function ocean(surface: Field, time: number, step: number): Surface {
    const at = surface.at(time);
    const positions = rest.mesh.positions.slice();
    const normals: number[] = [];
    const flow: number[] = [];
    let low = Infinity, high = -Infinity;
    for (let i = 0; i < positions.length; i += 3) {
      const { height, normal, velocity } = at(positions[i]!, positions[i + 2]!);
      positions[i + 1] = height;
      low = Math.min(low, height);
      high = Math.max(high, height);
      normals.push(normal.x, normal.y, normal.z);
      flow.push(velocity.x, velocity.z);
    }
    return {
      domain: id,
      step,
      mesh: { ...rest.mesh, positions, normals },
      flow,
      bounds: {
        min: { ...bounds.min, y: low },
        max: { ...bounds.max, y: high },
      },
    };
  }

  function wake(
    surface: Field,
    headingDegrees: number,
  ): ReturnType<IPool["wake"]> {
    const stamp = surface.at(0);
    const heading = headingDegrees * Math.PI / 180;
    const sin = Math.sin(heading), cos = Math.cos(heading);
    // fluid-engine-dev 94c300f src/jet/cell_centered_scalar_grid2.cpp:54-55.
    // A row contains columns cells but columns + 1 mesh vertices.
    const xs = Array.from(
      { length: columns },
      (_, i) => origin.x + (i + 0.5) * cellX,
    );
    const zs = Array.from(
      { length: rows },
      (_, i) => origin.z + (i + 0.5) * cellZ,
    );
    return (root, time, step) => {
      const depths: number[] = [];
      for (const worldZ of zs) for (const worldX of xs) {
        const x = worldX - root.x, z = worldZ - root.z;
        const water = depth +
          stamp(x * cos - z * sin, x * sin + z * cos).height;
        if (!(water > 0 &&
          Number.isFinite(water))) return { success: false, value: null, errors: [{
          domain: "constraint", kind: "range", severity: "error", path: "water.height", value: water,
          expected: "A positive finite depth.", reason: "The wake leaves a dry or unrepresentable surface sample.",
          fix: "Reduce the wake height to keep its entire footprint wet.",
          location: { subject: id, filmTime: time, point: { x: worldX, y: level, z: worldZ } },
        }] };
        depths.push(water);
      }
      return {
        success: true,
        value: sample({ ...initial, step, time, depth: depths }),
      };
    };
  }
  return { ...validation, value: { domain, rest, ocean, wake } };
}
type Result<T> = IAutoMovieResult<T, IAutoMovieConstraintError, null>;
type Field = IAutoMovieMotionMoved.ISurface;
type Surface = IAutoMovieFluidSurface;

type Point = IAutoMovieVector3;

interface IPool {
  readonly domain: IAutoMovieFluidDomain;
  readonly rest: Surface;
  ocean(surface: Field, time: number, step: number): Surface;
  wake(
    surface: Field,
    headingDegrees: number,
  ): (
    root: Point,
    time: number,
    step: number,
  ) => Result<Surface>;
}
