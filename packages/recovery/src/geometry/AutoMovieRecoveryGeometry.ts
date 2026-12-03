import {
  AutoMovieEnginePlanarArea,
  AutoMovieEngineSolidVector,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieMeshCriticalVertex,
  IAutoMovieMeshPlaneContour,
  IAutoMovieMeshPlaneCut,
  IAutoMovieMeshPlaneIntersection,
  IAutoMoviePlaneFrame,
  IAutoMovieRecoveryIndexedMesh,
} from "@automovie/interface";

import { cutExact as cutExactImplementation } from "../internal/mesh-observations/cutExact";
import { prepareCutExact as prepareCutExactImplementation } from "../internal/mesh-observations/prepareCutExact";

/** Pure vector and planar-coordinate operations for Recovery geometry. */
export namespace AutoMovieRecoveryGeometry {
  /**
   * Return the right-handed cross product of two vectors in the same Cartesian
   * frame. Reversing the argument order reverses the direction.
   */
  export function cross(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return AutoMovieEngineSolidVector.cross(a, b);
  }

  /**
   * Measure Euclidean distance between two points in the same frame. The result
   * uses their coordinate units.
   */
  export function dist(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): number {
    return AutoMovieRecoveryGeometry.len(AutoMovieRecoveryGeometry.sub(a, b));
  }

  /** Return the Euclidean inner product of two vectors in the same frame. */
  export function dot(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): number {
    return AutoMovieEngineSolidVector.dot(a, b);
  }

  /** Measure the Euclidean magnitude in the vector's coordinate units. */
  export function len(a: AutoMovieVector3Tuple): number {
    return AutoMovieEngineSolidVector.norm(a);
  }

  /**
   * Scale a Cartesian vector by the supplied multiplier. Return a new tuple in
   * its original frame.
   */
  export function mul(
    a: AutoMovieVector3Tuple,
    scale: number,
  ): AutoMovieVector3Tuple {
    return AutoMovieEngineSolidVector.scale(a, scale);
  }

  /**
   * Normalize a nonzero Cartesian vector to a unit direction. A zero vector
   * returns zero.
   */
  export function norm(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return AutoMovieEngineVector3.normalizeTuple(a);
  }

  /**
   * Measure a polygon's signed area in its planar coordinate units squared.
   * Counterclockwise order is positive. A contour with fewer than three
   * vertices has zero area.
   */
  export function signedArea(points: AutoMovieVector2Tuple[]): number {
    return AutoMovieEnginePlanarArea.measureTuples(points);
  }

  /**
   * Subtract the second Cartesian tuple from the first. Both use the same frame
   * and units.
   */
  export function sub(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return AutoMovieEngineSolidVector.sub(a, b);
  }

  /**
   * Project a point onto a cutting plane's `u` and `v` directions from its
   * origin. Return physical coordinates in the point's units.
   */
  export function to2(
    plane: IAutoMoviePlaneFrame,
    point: AutoMovieVector3Tuple,
  ): AutoMovieVector2Tuple {
    const relative: AutoMovieVector3Tuple = AutoMovieRecoveryGeometry.sub(
      point,
      plane.origin,
    );
    return [
      AutoMovieRecoveryGeometry.dot(relative, plane.u),
      AutoMovieRecoveryGeometry.dot(relative, plane.v),
    ];
  }

  /**
   * Intersect indexed triangles with a physical plane using binary64 cut
   * predicates. An optional supplied scalar chart determines signs and edge
   * fractions from height minus level. Keep isolated tangent contacts as
   * one-point open contours and split at graph junctions. An optional filter
   * receives original face IDs.
   */
  export function cutExact(
    skin: IAutoMovieRecoveryIndexedMesh,
    plane: IAutoMoviePlaneFrame,
    select?: ((triangle: number) => boolean) | undefined,
    chart?: IAutoMovieMeshPlaneCut.IScalarChart,
  ): IAutoMovieMeshPlaneContour[] {
    return cutExactImplementation(skin, plane, select, chart);
  }

  /**
   * Prepare reusable triangle cut queries. Keep source positions, incidence and
   * scalar heights unchanged while querying. Omit candidates to scan every
   * face. An explicit strictly increasing candidate list must include all faces
   * covering the level, including exact endpoints. Both provenance switches
   * default false. Enable them to retain exact emitting faces or ordered edge
   * ancestry.
   */
  export function prepareCutExact(
    skin: IAutoMovieRecoveryIndexedMesh,
    heights: readonly number[],
    retainSourceFaces: boolean | undefined = false,
    retainOrderedSource: boolean | undefined = false,
  ): (
    plane: IAutoMoviePlaneFrame,
    level: number,
    candidates?: readonly number[],
    select?: (triangle: number) => boolean,
  ) => IAutoMovieMeshPlaneContour[] {
    return prepareCutExactImplementation(
      skin,
      heights,
      retainSourceFaces,
      retainOrderedSource,
    );
  }
  /**
   * Classify critical vertices of a piecewise-linear height function. The
   * default `legacy-link-cycle-v1` qualifies a single cycle. Select
   * `boundary-regular-path-v1` to also recognize a qualifying regular boundary
   * fan. Equal heights are ordered by original vertex identity and physical
   * levels stay unchanged.
   */
  export function critical(
    skin: IAutoMovieRecoveryIndexedMesh,
    axis: AutoMovieVector3Tuple | undefined = [0, 1, 0],
    scalarHeights?: readonly number[] | undefined,
    policy:
      | ("legacy-link-cycle-v1" | "boundary-regular-path-v1")
      | undefined = "legacy-link-cycle-v1",
  ): IAutoMovieMeshCriticalVertex[] {
    /*
     * Classifies generic PL height vertices by connected lower and upper links.
     * Equal heights use a private symbolic address order without perturbing
     * physical coordinates. Bremer et al. 2004, sections II.C and III.A:
     * https://web.cs.ucdavis.edu/~hamann/BremerEdelsbrunnerHamannPascucci2004TVCG.pdf
     * The returned manifold flag denotes one cycle; other links remain legacy
     * unresolved observations. The default legacy-link-cycle-v1 policy preserves
     * that classification. Opt-in boundary-regular-path-v1 additionally omits a
     * strict regular boundary fan: a connected simple path, qualified incident
     * faces and radial edge incidence, no tied neighbor height, connected nonempty
     * lower/upper links and opposite boundary-end signs. This is a sufficient local
     * half-disk chart condition, not an embedding certificate. Turner, Robins and
     * Morgan 2024, Definition 4.6: https://doi.org/10.1007/s41468-024-00175-8
     */
    if (
      policy !== "legacy-link-cycle-v1" &&
      policy !== "boundary-regular-path-v1"
    )
      throw new Error("Unknown PL critical classification policy");
    const direction: AutoMovieVector3Tuple = AutoMovieRecoveryGeometry.norm(
      axis,
    );
    if (AutoMovieRecoveryGeometry.dot(direction, direction) === 0)
      throw new Error("Critical height axis is zero");
    if (scalarHeights && scalarHeights.length !== skin.vertices.length)
      throw new Error("PL scalar chart must align with source vertices");
    const heights: readonly number[] =
      scalarHeights ??
      skin.vertices.map((point: AutoMovieVector3Tuple): number =>
        AutoMovieRecoveryGeometry.dot(point, direction),
      );
    const boundaryPolicy: boolean = policy === "boundary-regular-path-v1";
    const invalidStars: Set<number> = new Set();
    const invalidAliases: Set<number> = new Set();
    const faces: Set<string> = new Set();
    const radialEdges: Map<string, ICriticalRadialEdgesEntry> = new Map();
    function edgeKey(a: number, b: number): string {
      return a < b ? `${a},${b}` : `${b},${a}`;
    }
    if (boundaryPolicy) {
      if (skin.canon.length !== skin.vertices.length)
        throw new Error(
          "Boundary classification needs aligned canonical addresses",
        );
      for (let i: number = 0; i < skin.vertices.length; i++) {
        const canonical: number = skin.canon[i]!;
        if (
          skin.vertices[i]!.length !== 3 ||
          canonical < 0 ||
          canonical >= skin.vertices.length
        )
          throw new Error(
            "Boundary classification needs positions and scalar heights",
          );
        if (
          skin.canon[canonical] !== canonical ||
          heights[i] !== heights[canonical] ||
          skin.vertices[i]!.some(
            (x: number, k: number): boolean => x !== skin.vertices[canonical]![k],
          )
        )
          invalidAliases.add(canonical);
      }
    }
    const links: Map<number, Map<number, Set<number>>> = new Map();
    function edge(vertex: number, a: number, b: number): void {
      if (!links.has(vertex)) links.set(vertex, new Map());
      const link: Map<number, Set<number>> = links.get(vertex)!;
      if (!link.has(a)) link.set(a, new Set());
      if (!link.has(b)) link.set(b, new Set());
      link.get(a)!.add(b);
      link.get(b)!.add(a);
    }
    for (const triangle of skin.triangles) {
      if (
        boundaryPolicy &&
        (triangle.length !== 3 ||
          triangle.some(
            (i: number): boolean => i < 0 || i >= skin.vertices.length,
          ))
      )
        throw new Error(
          "Boundary classification needs valid source face addresses",
        );
      const t: number[] = triangle.map((i: number): number => skin.canon[i]);
      if (boundaryPolicy) {
        const id: string = [...t]
          .sort((a: number, b: number): number => a - b)
          .join(",");
        const a: AutoMovieVector3Tuple = skin.vertices[t[0]]!,
          b: AutoMovieVector3Tuple = skin.vertices[t[1]]!,
          c: AutoMovieVector3Tuple = skin.vertices[t[2]]!;
        const u: number[] = b.map((x: number, i: number): number => x - a[i]!);
        const v: number[] = c.map((x: number, i: number): number => x - a[i]!);
        const area: number = Math.hypot(
          u[1]! * v[2]! - u[2]! * v[1]!,
          u[2]! * v[0]! - u[0]! * v[2]!,
          u[0]! * v[1]! - u[1]! * v[0]!,
        );
        // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
        if (
          new Set(t).size !== 3 ||
          faces.has(id) ||
          area <= 0 ||
          area === Infinity
        )
          for (const vertex of t) invalidStars.add(vertex);
        faces.add(id);
        // Count source uses before Set-based links can erase duplicate or collapsed incidence.
        for (let k: number = 0; k < 3; k++) {
          const p: number = t[k]!,
            q: number = t[(k + 1) % 3]!;
          const key: string = edgeKey(p, q);
          if (!radialEdges.has(key))
            radialEdges.set(key, { uses: 0, orientation: 0 });
          const incident: ICriticalIncident = radialEdges.get(key)!;
          incident.uses++;
          incident.orientation += p < q ? 1 : p > q ? -1 : 0;
        }
      }
      if (new Set(t).size !== 3) continue;
      for (let k: number = 0; k < 3; k++)
        edge(t[k], t[(k + 1) % 3], t[(k + 2) % 3]);
    }
    const events: IAutoMovieMeshCriticalVertex[] = [];
    for (const [vertex, link] of links) {
      const level: number = heights[vertex];
      function below(other: number): boolean {
        return (
          heights[other] < level || (heights[other] === level && other < vertex)
        );
      }
      function components(lower: boolean): number {
        const seen: Set<number> = new Set();
        let count: number = 0;
        for (const start of link.keys()) {
          if (seen.has(start) || below(start) !== lower) continue;
          count++;
          seen.add(start);
          const queue: number[] = [start];
          for (let k: number = 0; k < queue.length; k++)
            for (const other of link.get(queue[k])!)
              if (!seen.has(other) && below(other) === lower) {
                seen.add(other);
                queue.push(other);
              }
        }
        return count;
      }
      const lower: number = components(true),
        upper: number = components(false);
      const first: number = link.keys().next().value!;
      const connected: Set<number> = new Set([first]);
      const queue: number[] = [first];
      for (let k: number = 0; k < queue.length; k++)
        for (const other of link.get(queue[k])!)
          if (!connected.has(other)) {
            connected.add(other);
            queue.push(other);
          }
      const manifold: boolean =
        connected.size === link.size &&
        [...link.values()].every(
          (neighbours: Set<number>): boolean => neighbours.size === 2,
        );
      const flat: boolean = [...link.keys()].some(
        (other: number): boolean => heights[other] === level,
      );
      if (
        boundaryPolicy &&
        lower === 1 &&
        upper === 1 &&
        !flat &&
        !invalidStars.has(vertex) &&
        !invalidAliases.has(vertex) &&
        connected.size === link.size
      ) {
        const ends: number[] = [...link.keys()].filter(
          (other: number): boolean => link.get(other)!.size === 1,
        );
        const path: boolean =
          ends.length === 2 &&
          [...link.values()].every(
            (neighbors: Set<number>): boolean =>
              neighbors.size === 1 || neighbors.size === 2,
          );
        const opposite: boolean =
          path &&
          ((heights[ends[0]!]! < level && heights[ends[1]!]! > level) ||
            (heights[ends[0]!]! > level && heights[ends[1]!]! < level));
        const incidence: boolean =
          opposite &&
          [...link.keys()].every((other: number): boolean => {
            const radial: ICriticalRadial | undefined = radialEdges.get(
              edgeKey(vertex, other),
            );
            return (
              !invalidAliases.has(other) &&
              radial !== undefined &&
              (link.get(other)!.size === 1
                ? radial.uses === 1
                : radial.uses === 2 && radial.orientation === 0)
            );
          });
        // A simple path split into one strict lower and one strict upper interval has
        // exactly one sign transition. Its cone is a half-disk with a regular boundary
        // restriction, so the scalar is a local boundary-preserving chart coordinate.
        if (incidence) continue;
      }
      if (lower !== 1 || upper !== 1 || !manifold)
        events.push({
          vertex,
          level,
          p: skin.vertices[vertex],
          lower,
          upper,
          flat,
          manifold,
        });
    }
    return events.sort(
      (
        a: IAutoMovieMeshCriticalVertex,
        b: IAutoMovieMeshCriticalVertex,
      ): number => a.level - b.level || a.vertex - b.vertex,
    );
  }

  /**
   * Build a right-handed orthonormal cutting frame from finite Cartesian
   * tuples. The supplied origin is retained by reference. The normal sets `n`,
   * and `v` follows the projected reference. A zero normal or projected
   * reference length below 1e-6 throws.
   */
  export function planeFrame(
    origin: AutoMovieVector3Tuple,
    normal: AutoMovieVector3Tuple,
    reference: AutoMovieVector3Tuple,
  ): IAutoMoviePlaneFrame {
    if (AutoMovieRecoveryGeometry.len(normal) === 0) throw new Error("Cutting plane normal is zero");
    const n: AutoMovieVector3Tuple = AutoMovieRecoveryGeometry.norm(normal);
    const projected: AutoMovieVector3Tuple = AutoMovieRecoveryGeometry.sub(
      reference,
      AutoMovieRecoveryGeometry.mul(
        n,
        AutoMovieRecoveryGeometry.dot(reference, n),
      ),
    );
    if (AutoMovieRecoveryGeometry.len(projected) < 1e-6)
      throw new Error("Plane reference is parallel to its normal");
    const v: AutoMovieVector3Tuple = AutoMovieRecoveryGeometry.norm(projected);
    return { origin, n, u: AutoMovieRecoveryGeometry.cross(v, n), v };
  }

  /**
   * Prepare a supporting-face orientation witness for classifying section
   * contours. Supply the registered material-side sign when known. Omit it to
   * infer orientation from the source's signed volume. Zero inferred volume
   * throws.
   */
  export function sourceOrientation(
    skin: IAutoMovieRecoveryIndexedMesh,
    orientation: ("signed-volume" | 1 | -1) | undefined = "signed-volume",
  ): (
    plane: IAutoMoviePlaneFrame,
    polyline: IAutoMovieMeshPlaneContour,
  ) => number {
    const edges: Map<string, number[]> = new Map();
    function key(a: number, b: number): string {
      return a < b ? `${a},${b}` : `${b},${a}`;
    }
    let volume: number = 0;
    skin.triangles.forEach((t: [number, number, number], i: number): void => {
      volume += AutoMovieRecoveryGeometry.dot(
        skin.vertices[t[0]],
        AutoMovieRecoveryGeometry.cross(
          AutoMovieRecoveryGeometry.sub(skin.vertices[t[1]], skin.vertices[t[0]]),
          AutoMovieRecoveryGeometry.sub(skin.vertices[t[2]], skin.vertices[t[0]]),
        ),
      );
      for (let k: number = 0; k < 3; k++) {
        const id: string = key(skin.canon[t[k]], skin.canon[t[(k + 1) % 3]]);
        if (!edges.has(id)) edges.set(id, []);
        edges.get(id)!.push(i);
        if (orientation !== "signed-volume") {
          const at: string = key(skin.canon[t[k]], skin.canon[t[k]]);
          if (!edges.has(at)) edges.set(at, []);
          edges.get(at)!.push(i);
        }
      }
    });
    const outward: number =
      orientation === "signed-volume" ? Math.sign(volume) : orientation;
    if (!outward) throw new Error("Source orientation has zero signed volume");
    return (
      plane: IAutoMoviePlaneFrame,
      polyline: IAutoMovieMeshPlaneContour,
    ): number => {
      if (!polyline.closed)
        throw new Error("An open arc does not define a material winding");
      for (let i: number = 0; i < polyline.pts.length; i++) {
        const a: IAutoMovieMeshPlaneIntersection = polyline.pts[i],
          b: IAutoMovieMeshPlaneIntersection =
            polyline.pts[(i + 1) % polyline.pts.length];
        const other: number[] = edges.get(key(b.a, b.b)) ?? [];
        const triangle: number | undefined = (
          edges.get(key(a.a, a.b)) ?? []
        ).find((t: number): boolean => other.includes(t));
        if (triangle === undefined || AutoMovieRecoveryGeometry.dist(a.p, b.p) < 1e-12) continue;
        const t: [number, number, number] = skin.triangles[triangle];
        const normal: AutoMovieVector3Tuple = AutoMovieRecoveryGeometry.mul(
          AutoMovieRecoveryGeometry.cross(
            AutoMovieRecoveryGeometry.sub(
              skin.vertices[t[1]],
              skin.vertices[t[0]],
            ),
            AutoMovieRecoveryGeometry.sub(
              skin.vertices[t[2]],
              skin.vertices[t[0]],
            ),
          ),
          outward,
        );
        const sense: number = Math.sign(
          AutoMovieRecoveryGeometry.dot(
            AutoMovieRecoveryGeometry.sub(b.p, a.p),
            AutoMovieRecoveryGeometry.cross(plane.n, normal),
          ),
        );
        if (sense)
          return (
            sense *
            Math.sign(
              AutoMovieRecoveryGeometry.signedArea(
                polyline.pts.map(
                  (p: IAutoMovieMeshPlaneIntersection): AutoMovieVector2Tuple =>
                    AutoMovieRecoveryGeometry.to2(plane, p.p),
                ),
              ),
            )
          );
      }
      throw new Error(
        "Closed source contour lacks a supporting-face orientation witness",
      );
    };
  }
}

interface ICriticalRadialEdgesEntry {
  uses: number;
  orientation: number;
}

interface ICriticalIncident {
  uses: number;
  orientation: number;
}

interface ICriticalRadial {
  uses: number;
  orientation: number;
}
