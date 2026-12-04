import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieSceneCollision,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import { FindAutoMovieCollisionWitnessData } from "./FindAutoMovieCollisionWitnessData";
import type { collectCollisionParts } from "./collectCollisionParts";
import { readCollisionTopology } from "./readCollisionTopology";

/*
 * Search the drawn surface of each part of a candidate pair for a point inside
 * the other part's solid deeper than the allowance at that point.
 *
 * Vertices are tested first, then drawn edges: two penetrating closed surfaces
 * meet along curves that end where an edge of one crosses the other, so when
 * both directions are searched completely without a witness the drawn surfaces
 * do not penetrate beyond the tolerance, and the pair is clear.
 * Parameter props: The pair, the part solids and surfaces, the allowance law and
 * the shared work budget.
 * Returns: A witness, a proof of clearance, an exhausted budget, or an
 * incomplete search.
 */
export function findCollisionWitness(
  props: findCollisionWitness.IProps,
): findCollisionWitness.IOutcome {
  const { pair, surfaces, solidOf, allowance, budget } = props;
  let limited: boolean = false;
  let complete: boolean = true;
  for (const [mover, holder] of [
    [pair.first, pair.second],
    [pair.second, pair.first],
  ] as const) {
    const source: AutoMovieRenderInspectionGeometry.IPartSurface | undefined =
      surfaces.get(mover);
    const holderSolid: findCollisionWitness.ISolidResult = solidOf(holder);
    if (
      source === undefined ||
      (!holderSolid.success && holderSolid.type === "incomplete")
    ) {
      complete = false;
      continue;
    }
    if (!holderSolid.success && holderSolid.type === "budget") {
      limited = true;
      continue;
    }
    const posed: collectCollisionParts.ISurfaceRead = source.read();
    if (!posed.success && posed.type === "budget") {
      limited = true;
      continue;
    }
    if (!posed.success && posed.type === "incomplete") {
      complete = false;
      continue;
    }
    const found: findCollisionWitness.IOutcome = searchDirection({
      mover,
      holder,
      source,
      posed: posed.surface,
      solid: holderSolid.solid,
      allowance,
      budget,
    });
    if (found.success && found.type === "witness") return found;
    if (!found.success && found.type === "budget") limited = true;
  }
  return limited
    ? { success: false, type: "budget" }
    : complete
      ? { success: true, type: "clear" }
      : { success: false, type: "incomplete" };
}

/*
 * Inputs, solids and outcomes of the witness search.
 */
export namespace findCollisionWitness {
  /*
   * The pair, its surfaces and solids, the allowance law and the work budget.
   */
  export interface IProps {
    /*
     * The candidate pair.
     */
    readonly pair: Pick<IAutoMovieSceneCollision.IFinding, "first" | "second">;
    /*
     * Lazy drawn surfaces by part.
     */
    readonly surfaces: AutoMovieRenderInspectionGeometry.IResult["surfaces"];
    /*
     * Memoized solid of a part.
     */
    readonly solidOf: (id: string) => ISolidResult;
    /*
     * Allowed depth for a witness on the mover's surface labelled `moverJoint`
     * inside the holder near `holderJoint`.
     */
    readonly allowance: (
      mover: string,
      moverJoint: string | undefined,
      holderJoint: string | undefined,
    ) => number;
    /*
     * Comparisons and triangle visits the frame may still spend.
     */
    readonly budget: IPropsBudget;
  }

  /*
   * A witness point with its depth, proven clearance, exhausted work, or an
   * incomplete search.
   */
  export type IOutcome = IWitness | IClear | IBudget | IIncomplete;

  export interface IWitness {
    readonly success: true;
    readonly type: "witness";
    readonly point: IAutoMovieVector3;
    readonly separation: number;
  }

  export interface IClear {
    readonly success: true;
    readonly type: "clear";
  }

  export interface IBudget {
    readonly success: false;
    readonly type: "budget";
  }

  export interface IIncomplete {
    readonly success: false;
    readonly type: "incomplete";
  }

  export type ISolidResult = IAvailableSolid | IBudget | IIncomplete;

  export interface IAvailableSolid {
    readonly success: true;
    readonly solid: ISolid;
  }

  /*
   * A solid a drawn surface vertex or edge can be tested against.
   */
  export interface ISolid {
    /*
     * World bounds of the solid, or null when its distance is cheap everywhere.
     */
    readonly bounds: THREE.Box3 | null;
    /*
     * Pose error of the solid's surface in world metres.
     */
    readonly error: number;
    /*
     * Triangle visits one point query costs.
     */
    readonly cost: number;
    /*
     * Signed distance of a point, negative inside, with the joint of the
     * nearest surface.
     */
    readonly distance: (point: THREE.Vector3) => IDepth;
    /*
     * The deepest point of a segment, or null when the segment cannot pass
     * the limit. Exhausted triangle work defers the query.
     */
    readonly deepest: (
      a: THREE.Vector3,
      b: THREE.Vector3,
      limit: number,
      budget: IPropsBudget,
    ) => IEdgeQueryResult;
  }

  /*
   * A signed depth and the joint owning the nearest holder surface.
   */
  export interface IDepth {
    /*
     * Signed distance in metres, negative inside.
     */
    readonly separation: number;
    /*
     * Joint of the nearest holder surface, when the holder is a labelled skin.
     */
    readonly joint?: string;
  }

  /*
   * Memoize each part's solid: an exact displayed shape or a closed drawn
   * surface, an incomplete outcome when the part bounds no solid, or exhausted
   * work when its surface exceeds the vertex allowance.
   */
  export function createSolidLookup(
    parts: ReadonlyMap<string, IAutoMovieSceneCollision.IPart>,
    surfaces: AutoMovieRenderInspectionGeometry.IResult["surfaces"],
  ): IProps["solidOf"] {
    // Each evaluated layer and placement owns its memo, including misses.
    const cache: Map<string, ISolidResult> = new Map();
    return (id: string): ISolidResult => {
      const previous: ISolidResult | undefined = cache.get(id);
      if (previous !== undefined) return previous;
      const result: ISolidResult = solid(parts.get(id), surfaces.get(id));
      cache.set(id, result);
      return result;
    };
  }

  /** The `budget` of `IProps`. */
  export interface IPropsBudget {
    comparisons: number;
    surfaceTriangles: number;
  }

  function solid(
    part: IAutoMovieSceneCollision.IPart | undefined,
    surface: AutoMovieRenderInspectionGeometry.IPartSurface | undefined,
  ): ISolidResult {
    const geometry: IAutoMovieSceneCollision.IPart["geometry"] | undefined = part?.geometry;
    if (geometry?.kind === "shape" && geometry.basis === "displayed") {
      const distance: (a: IAutoMovieVector3, b: IAutoMovieVector3) => number =
        AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(geometry.collider.shape)(
          geometry.collider.pose,
        );
      return {
        success: true,
        solid: {
          bounds: null,
          error: 0,
          cost: 0,
          distance: (point: THREE.Vector3): IDepth => ({
            separation: distance(point, point),
          }),
          deepest: (a: THREE.Vector3, b: THREE.Vector3, limit: number) =>
            convexDeepest(distance, a, b, limit),
        },
      };
    }
    if (surface === undefined || surface.owns !== undefined)
      return { success: false, type: "incomplete" };
    const posed: collectCollisionParts.ISurfaceRead = surface.read();
    if (!posed.success) return posed;
    if (!posed.surface.closed) return { success: false, type: "incomplete" };
    const native: AutoMovieRenderInspectionGeometry.ISurface = posed.surface;
    return {
      success: true,
      solid: {
        bounds: native.bounds,
        error: native.error,
        cost: native.triangles.length / 3,
        distance: (point: THREE.Vector3): IDepth =>
          closedDistance(native, point),
        deepest: (
          a: THREE.Vector3,
          b: THREE.Vector3,
          limit: number,
          budget: IPropsBudget,
        ): IEdgeQueryResult => closedDeepest(native, a, b, -limit, budget),
      },
    };
  }
}

/*
 * Test one part's drawn vertices, then its drawn edges, against the other's
 * solid.
 */
function searchDirection(
  direction: ISearchDirection,
): findCollisionWitness.IOutcome {
  const { mover, source, posed, solid, allowance, budget } = direction;
  const reach: THREE.Box3 | null =
    solid.bounds === null
      ? null
      : solid.bounds.clone().expandByScalar(solid.error + posed.error);
  function spend(cost: number): boolean {
    if (budget.comparisons === 0 || !spendTriangles(budget, cost)) return false;
    --budget.comparisons;
    return true;
  }
  for (const vertex of posed.drawn) {
    const point: THREE.Vector3 = posed.values[vertex]!;
    if (reach !== null && !reach.containsPoint(point)) continue;
    if (source.owns !== undefined && !source.owns(point)) continue;
    if (!spend(solid.cost)) return { success: false, type: "budget" };
    const depth: findCollisionWitness.IDepth = solid.distance(point);
    const limit: number =
      -allowance(mover, posed.label?.(vertex), depth.joint) -
      tolerance(posed.error + solid.error, point);
    if (depth.separation < limit) return witness(point, depth.separation);
  }
  const box: THREE.Box3 = new THREE.Box3();
  for (const [a, b] of readCollisionTopology.drawnEdges(posed)) {
    const start: THREE.Vector3 = posed.values[a]!;
    const end: THREE.Vector3 = posed.values[b]!;
    if (reach !== null && !reach.intersectsBox(box.setFromPoints([start, end])))
      continue;
    if (source.owns !== undefined && !source.owns(start) && !source.owns(end))
      continue;
    if (!spend(0)) return { success: false, type: "budget" };
    // Before the deepest point and its joints are known, only the bare
    // tolerance can reject the edge: no window can be tighter than zero.
    const edgeTolerance: number = tolerance(
      posed.error + solid.error,
      start,
      end,
    );
    const deepest: IEdgeQueryResult = solid.deepest(
      start,
      end,
      -edgeTolerance,
      budget,
    );
    if (deepest === "budget") return { success: false, type: "budget" };
    if (deepest === null) continue;
    const near: number =
      deepest.point.distanceToSquared(start) <=
      deepest.point.distanceToSquared(end)
        ? a
        : b;
    const limit: number =
      -allowance(mover, posed.label?.(near), deepest.joint) - edgeTolerance;
    if (
      deepest.separation < limit &&
      (source.owns === undefined || source.owns(deepest.point))
    )
      return witness(deepest.point, deepest.separation);
  }
  return { success: true, type: "clear" };
}

/*
 * A witness outcome with a plain point.
 */
function witness(
  point: THREE.Vector3,
  separation: number,
): findCollisionWitness.IOutcome {
  return {
    success: true,
    type: "witness",
    point: { x: point.x, y: point.y, z: point.z },
    separation,
  };
}

/*
 * Pose error plus the single-precision allowance at these coordinates.
 */
function tolerance(error: number, ...points: THREE.Vector3[]): number {
  let scale: number = 1;
  for (const point of points)
    scale = Math.max(
      scale,
      Math.abs(point.x),
      Math.abs(point.y),
      Math.abs(point.z),
    );
  return error + 32 * 2 ** -23 * scale;
}

/* Reserve the full bound on triangle visits before starting a scan. */
function spendTriangles(
  budget: findCollisionWitness.IPropsBudget,
  visits: number,
): boolean {
  if (budget.surfaceTriangles < visits) return false;
  budget.surfaceTriangles -= visits;
  return true;
}

/*
 * The deepest point of a segment inside a convex solid. The Engine reads the
 * segment's least signed distance first; along a segment the signed distance to
 * a convex solid is convex, so a bracketing search locates the point, to
 * `DEEPEST` along the segment: the depth there differs from the deepest by at
 * most that much, since a signed distance changes no faster than the point
 * moves.
 */
function convexDeepest(
  distance: (a: IAutoMovieVector3, b: IAutoMovieVector3) => number,
  a: THREE.Vector3,
  b: THREE.Vector3,
  limit: number,
): IDeepestPoint | null {
  if (distance(a, b) >= limit) return null;
  function at(t: number): THREE.Vector3 {
    return new THREE.Vector3().lerpVectors(a, b, t);
  }
  function value(t: number): number {
    const point: THREE.Vector3 = at(t);
    return distance(point, point);
  }
  const span: number = a.distanceTo(b);
  let low: number = 0;
  let high: number = 1;
  while ((high - low) * span > DEEPEST) {
    const left: number = low + (high - low) / 3;
    const right: number = high - (high - low) / 3;
    if (value(left) <= value(right)) high = right;
    else low = left;
  }
  const point: THREE.Vector3 = at((low + high) / 2);
  return { point, separation: distance(point, point) };
}

/*
 * The deepest point of a segment inside a closed drawn surface. The segment
 * changes side only where it crosses a triangle, so the middle of each span
 * between consecutive crossings is tested for containment and depth.
 */
function closedDeepest(
  surface: AutoMovieRenderInspectionGeometry.ISurface,
  a: THREE.Vector3,
  b: THREE.Vector3,
  padding: number,
  budget: findCollisionWitness.IPropsBudget,
): IEdgeQueryResult {
  const ray: THREE.Ray = new THREE.Ray(a, new THREE.Vector3().subVectors(b, a));
  const length: number = ray.direction.length();
  if (length <= 0) return null;
  const { triangles, values } = surface;
  const triangleCount: number = triangles.length / 3;
  // Keep the crossing reservation independent of the boxes screened out.
  if (!spendTriangles(budget, triangleCount)) return "budget";
  ray.direction.divideScalar(length);
  const crossings: number[] = [0, 1];
  const hit: THREE.Vector3 = new THREE.Vector3();
  for (const { ordinal } of readCollisionTopology.crossingTriangles(
    surface,
    a,
    b,
    padding,
  )) {
    const i: number = ordinal * 3;
    if (
      ray.intersectTriangle(
        values[triangles[i]!]!,
        values[triangles[i + 1]!]!,
        values[triangles[i + 2]!]!,
        false,
        hit,
      ) !== null
    ) {
      const t: number = hit.distanceTo(a) / length;
      if (t > 0 && t < 1) crossings.push(t);
    }
  }
  // One winding pass per proposed span bounds the work even when coincident
  // crossings leave some spans empty.
  if (!spendTriangles(budget, triangleCount * (crossings.length - 1)))
    return "budget";
  crossings.sort((x: number, y: number): number => x - y);
  let best: IDeepestPoint | null = null;
  for (let i: number = 0; i + 1 < crossings.length; ++i) {
    if (crossings[i + 1]! - crossings[i]! <= 0) continue;
    const point: THREE.Vector3 = new THREE.Vector3().lerpVectors(
      a,
      b,
      (crossings[i]! + crossings[i + 1]!) / 2,
    );
    const depth: findCollisionWitness.IDepth = closedDistance(surface, point);
    if (best === null || depth.separation < best.separation)
      best = { ...depth, point };
  }
  return best;
}

/*
 * Signed distance to a closed drawn surface. An exact directed cycle can
 * substitute its integer ray degree for the generalized winding sum. The
 * original nearest projection, triangle order and joint attribution apply to
 * both classifications.
 */
function closedDistance(
  surface: AutoMovieRenderInspectionGeometry.ISurface,
  point: THREE.Vector3,
): findCollisionWitness.IDepth {
  const degree: number | undefined = readCollisionTopology.rayWinding(
    surface,
    point,
  );
  const angle: ITriangleAngle | undefined =
    degree === undefined ? prepareTriangleAngle(point) : undefined;
  const triangle: THREE.Triangle = new THREE.Triangle();
  const closest: THREE.Vector3 = new THREE.Vector3();
  let solidAngle: number = 0;
  let nearest: number = Infinity;
  let owner: number = -1;
  const { triangles, values } = surface;
  for (let i: number = 0; i < triangles.length; i += 3) {
    const pa: THREE.Vector3 = values[triangles[i]!]!;
    const pb: THREE.Vector3 = values[triangles[i + 1]!]!;
    const pc: THREE.Vector3 = values[triangles[i + 2]!]!;
    if (angle !== undefined) solidAngle += angle(pa, pb, pc);
    triangle.set(pa, pb, pc);
    const gap: number = triangle
      .closestPointToPoint(point, closest)
      .distanceTo(point);
    if (gap < nearest) {
      nearest = gap;
      owner = triangles[i]!;
    }
  }
  let inside: boolean;
  if (
    degree !== undefined &&
    nearest > surface.error &&
    Number.isFinite(nearest)
  )
    inside = Math.abs(degree) > 0.5;
  else {
    // Near a surface retain the original floating winding, including the
    // sign of a zero-distance witness. The nearest projection is already done.
    if (angle === undefined) {
      const nearAngle: ITriangleAngle = prepareTriangleAngle(point);
      for (let i: number = 0; i < triangles.length; i += 3)
        solidAngle += nearAngle(
          values[triangles[i]!]!,
          values[triangles[i + 1]!]!,
          values[triangles[i + 2]!]!,
        );
    }
    inside =
      Math.abs(solidAngle / FindAutoMovieCollisionWitnessData.FOUR_PI) > 0.5;
  }
  const joint: string | undefined =
    owner < 0 ? undefined : surface.label?.(owner);
  return {
    separation: inside ? -nearest : nearest,
    ...(joint === undefined ? {} : { joint }),
  };
}

type ITriangleAngle = (
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3,
) => number;

function prepareTriangleAngle(point: THREE.Vector3): ITriangleAngle {
  const a: THREE.Vector3 = new THREE.Vector3();
  const b: THREE.Vector3 = new THREE.Vector3();
  const c: THREE.Vector3 = new THREE.Vector3();
  const cross: THREE.Vector3 = new THREE.Vector3();
  return (pa, pb, pc): number => {
    a.subVectors(pa, point);
    b.subVectors(pb, point);
    c.subVectors(pc, point);
    const la: number = a.length();
    const lb: number = b.length();
    const lc: number = c.length();
    const numerator: number = a.dot(cross.crossVectors(b, c));
    const denominator: number =
      la * lb * lc + a.dot(b) * lc + a.dot(c) * lb + b.dot(c) * la;
    return 2 * Math.atan2(numerator, denominator);
  };
}

interface ISearchDirection {
  mover: string;
  holder: string;
  source: AutoMovieRenderInspectionGeometry.IPartSurface;
  posed: AutoMovieRenderInspectionGeometry.ISurface;
  solid: findCollisionWitness.ISolid;
  allowance: findCollisionWitness.IProps["allowance"];
  budget: findCollisionWitness.IProps["budget"];
}

/*
 * How near the deepest point of a segment inside a convex solid is located,
 * metres along the segment: a tenth of a millimetre, below any depth a camera
 * reads, where 48 thirds had located it to nanometres.
 */
const DEEPEST: number = 1e-4;

type IEdgeQueryResult = IDeepestPoint | "budget" | null;

interface IDeepestPoint extends findCollisionWitness.IDepth {
  readonly point: THREE.Vector3;
}
