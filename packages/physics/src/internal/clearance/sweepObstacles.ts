import {
  AutoMovieGeometryBinary64Operations as Exact,
  type AutoMovieGeometryPhysics,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMoviePhysicsSweep } from "../../physics/collision/IAutoMoviePhysicsSweep";
import { prepareObstacle } from "./prepareObstacle";

// Godot 7c97c297 modules/jolt_physics/spaces/
// jolt_physics_direct_space_state_3d.cpp:76-170. Test the whole prefix so
// an exit before the endpoint cannot hide an earlier crossing. Keep initial
// overlaps as in JoltPhysics 7f019b73 UnitTests/Physics/CastShapeTests.cpp:143-197.
export function sweepObstacles(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  radius: number,
  shapes: readonly IAutoMovieEnvironmentCollisionShape[],
): IAutoMoviePhysicsSweep {
  if (
    !(radius >=
    0) ||
    ![radius, from.x, from.y, from.z, to.x, to.y, to.z].every(Number.isFinite)
  )
    return {
      type: "uncertain", safe: null, interval: [0, 1], ids: shapes.map((
        shape,
      ) => shape.id),
      reason: "A cast needs finite endpoints and a finite nonnegative radius.",
    };
  const candidates: [string, AutoMovieGeometryPhysics.SegmentDistance | null][] = [];
  for (const shape of shapes) {
    const { min, max } = shape.bounds;
    if (axes.some((axis) =>
      Exact.binary64SumProductsSign([[Math.min(from[axis], to[axis])], [-max[axis]], [-radius]]) === 1 ||
      Exact.binary64SumProductsSign([[min[axis]], [-Math.max(from[axis], to[axis])], [-radius]]) === 1))
      continue;
    candidates.push([shape.id, prepareObstacle(shape)]);
  }
  function prefix(
    end: IAutoMovieVector3,
    safe: number | null,
    hit: number,
  ): IAutoMoviePhysicsSweep {
    const overlap: string[] = [];
    const unresolved: string[] = [];
    for (const [id, distance] of candidates) {
      const d: number = distance ? distance(from, end) : NaN;
      if (!Number.isFinite(d)) unresolved.push(id);
      else if (d <= radius) overlap.push(id);
    }
    if (overlap.length && (hit === 0 || !unresolved.length))
      return { type: "hit", safe, hit, ids: overlap };
    if (unresolved.length) return {
      type: "uncertain", safe, ids: unresolved, interval: [safe ?? 0, hit],
      reason: "At least one candidate lacks a finite segment distance.",
    };
    return { type: "clear" };
  }
  const start: IAutoMoviePhysicsSweep = prefix(from, null, 0);
  if (start.type !== "clear") return start;
  const end: IAutoMoviePhysicsSweep = prefix(to, 0, 1);
  if (end.type !== "hit") return end;
  let low: number = 0;
  let high: number = 1;
  let ids: readonly string[] = end.ids;
  for (;;) {
    const t: number = low + (high - low) / 2;
    if (t === low || t === high)
      return { type: "hit", safe: low, hit: high, ids };
    const result: IAutoMoviePhysicsSweep = prefix(
      {
        x: (1 - t) * from.x + t * to.x,
        y: (1 - t) * from.y + t * to.y,
        z: (1 - t) * from.z + t * to.z,
      },
      low,
      t,
    );
    if (result.type === "uncertain") return result;
    if (result.type === "clear") low = t;
    else {
      high = t;
      ids = result.ids;
    }
  }
}

const axes: readonly ("x" | "y" | "z")[] = ["x", "y", "z"];
