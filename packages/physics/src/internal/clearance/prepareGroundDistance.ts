import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarGeometry,
  AutoMovieGeometryVector3 as V,
  type AutoMovieGeometryPhysics,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Closest point on a bounded planar sheet, including every hole rim. */
export function prepareGroundDistance(
  ground: IAutoMovieEnvironmentGroundGeometry,
): AutoMovieGeometryPhysics.SegmentDistance | null {
  const { rule } = ground;
  if (rule.kind !== "constant" && rule.kind !== "plane") return null;
  const height: number = rule.kind === "constant"
    ? rule.value
    : rule.originHeight;
  const x: number = rule.kind === "constant" ? 0 : rule.slopeX;
  const z: number = rule.kind === "constant" ? 0 : rule.slopeZ;
  const length: number = Math.hypot(x, 1, z);
  const normal: IAutoMovieVector3 = {
    x: -x / length,
    y: 1 / length,
    z: -z / length,
  };
  const rings: IAutoMoviePlanarPoint[][] = [ground.boundary, ...ground.holes]
    .map((loop) => loop.map((p) => ({ x: p.x, y: p.z })));
  const edges: IAutoMovieVector3[][] = rings.map((ring) => ring.map((p) =>
    ({ x: p.x, z: p.y, y: height + x * p.x + z * p.y })));
  function inside(p: IAutoMovieVector3): boolean {
    const point: IAutoMoviePlanarPoint = { x: p.x, y: p.z };
    for (let i: number = 0; i < rings.length; i++)
      if (
        AutoMovieGeometryPlanarGeometry.pointInPolygon(point, rings[i]!) !==
        (i ===
        0)
      )
        return false;
    return true;
  }
  function offset(p: IAutoMovieVector3): number {
    return (p.y - (height + x * p.x + z * p.z)) / length;
  }
  return (a, b) => {
    const da: number = offset(a);
    const db: number = offset(b);
    let best: number = Infinity;
    if (inside(V.add(a, V.scale(normal, -da)))) best = Math.abs(da);
    if (inside(V.add(b, V.scale(normal, -db))))
      best = Math.min(best, Math.abs(db));
    // A linear height difference has an interior minimum in absolute
    // value only at a crossing. The rest of the boundary consists of edges.
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t: number = da / (da - db);
      if (inside(V.add(V.scale(a, 1 - t), V.scale(b, t)))) return 0;
    }
    for (const ring of edges)
      for (let i: number = 0; i < ring.length; i++)
        best = Math.min(best, AutoMovieGeometryMath.segmentSegmentDistance(
          a, b, ring[i]!, ring[(i + 1) % ring.length]!,
        ));
    return best;
  };
}
