import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieMeshCriticalVertex,
  IAutoMovieRecoveryIndexedMesh,
} from "../contracts";

import type { IRecoveryVertexLink } from "../mesh-topology/IRecoveryVertexLink";
import { classifyRecoveryVertexLink } from "../mesh-topology/classifyRecoveryVertexLink";
import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { linkRecoveryTriangle } from "../mesh-topology/linkRecoveryTriangle";
import { walkRecoveryComponents } from "../mesh-topology/walkRecoveryComponents";
import { measureRecoveryHeights } from "./measureRecoveryHeights";

/**
 * Classify critical vertices of a piecewise-linear height function.
 *
 * A vertex is classified by its connected lower and upper links (Bremer et
 * al. 2004, sections II.C and III.A). Equal heights are ordered by a private
 * symbolic address order, without perturbing physical coordinates. A strict
 * regular boundary fan is regular, not an event: a connected simple path,
 * qualified incident faces and radial edge incidence, no tied neighbour
 * height, connected nonempty lower and upper links and opposite boundary-end
 * signs (Turner, Robins and Morgan 2024, Definition 4.6). That condition is a
 * sufficient local half-disk chart, not an embedding certificate.
 *
 * @param skin The indexed mesh with its canonical addresses.
 * @param axis The height direction, used when no scalar heights are given.
 * @param scalarHeights One height per vertex, in place of the axis.
 * @returns The critical vertices. The manifold flag marks a link of one cycle
 *   and the border flag one of a simple path; any other link is no surface,
 *   and the planar flag tells whether cuts on each side of the vertex still
 *   show one.
 * @throws For a zero axis, heights or canonical addresses that do not align
 *   with the vertices, and an address out of range.
 * @see https://web.cs.ucdavis.edu/~hamann/BremerEdelsbrunnerHamannPascucci2004TVCG.pdf
 * @see https://doi.org/10.1007/s41468-024-00175-8
 */
export function findRecoveryCriticalVertices(
  skin: IAutoMovieRecoveryIndexedMesh,
  axis: AutoMovieVector3Tuple | undefined = [0, 1, 0],
  scalarHeights?: readonly number[] | undefined,
): IAutoMovieMeshCriticalVertex[] {
  const direction: AutoMovieVector3Tuple = AutoMovieGeometryVector3.normalizeTuple(
    axis,
  );
  if (AutoMovieGeometrySolidVector.dot(direction, direction) === 0)
    throw new Error("Critical height axis is zero");
  if (scalarHeights && scalarHeights.length !== skin.vertices.length)
    throw new Error("PL scalar chart must align with source vertices");
  const heights: readonly number[] =
    scalarHeights ?? measureRecoveryHeights(skin.vertices, direction);
  const invalidStars: Set<number> = new Set();
  const invalidAliases: Set<number> = new Set();
  const radialEdges: Map<number, ICriticalRadialEdgesEntry> = new Map();
  if (skin.canon.length !== skin.vertices.length)
    throw new Error(
      "Critical classification needs aligned canonical addresses",
    );
  for (let i: number = 0; i < skin.vertices.length; i++) {
    const canonical: number = skin.canon[i]!;
    if (canonical < 0 || canonical >= skin.vertices.length)
      throw new Error(
        "Critical classification needs positions and scalar heights",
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
  const links: Map<number, Map<number, Set<number>>> = new Map();
  function linkOf(vertex: number): Map<number, Set<number>> {
    const link: Map<number, Set<number>> = links.get(vertex) ?? new Map();
    links.set(vertex, link);
    return link;
  }
  for (const triangle of skin.triangles) {
    if (
      triangle.some(
        (i: number): boolean => i < 0 || i >= skin.vertices.length,
      )
    )
      throw new Error(
        "Critical classification needs valid source face addresses",
      );
    const t: number[] = triangle.map((i: number): number => skin.canon[i]);
    const collapsed: boolean = new Set(t).size !== 3;
    const a: AutoMovieVector3Tuple = skin.vertices[t[0]]!,
      b: AutoMovieVector3Tuple = skin.vertices[t[1]]!,
      c: AutoMovieVector3Tuple = skin.vertices[t[2]]!;
    const u: number[] = b.map((x: number, i: number): number => x - a[i]!);
    const v: number[] = c.map((x: number, i: number): number => x - a[i]!);
    const area: number = AutoMovieGeometryMath.hypot(
      u[1]! * v[2]! - u[2]! * v[1]!,
      u[2]! * v[0]! - u[0]! * v[2]!,
      u[0]! * v[1]! - u[1]! * v[0]!,
    );
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (
      collapsed ||
      linkRecoveryTriangle(linkOf, t) ||
      area <= 0 ||
      area === Infinity
    )
      for (const vertex of t) invalidStars.add(vertex);
    // Count source uses before Set-based links can erase duplicate or collapsed incidence.
    for (let k: number = 0; k < 3; k++) {
      const p: number = t[k]!,
        q: number = t[(k + 1) % 3]!;
      const key: number = keyRecoveryMeshEdge(p, q);
      if (!radialEdges.has(key))
        radialEdges.set(key, { uses: 0, orientation: 0 });
      const incident: ICriticalIncident = radialEdges.get(key)!;
      incident.uses++;
      incident.orientation += p < q ? 1 : p > q ? -1 : 0;
    }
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
      function inside(other: number): boolean {
        return below(other) === lower;
      }
      return walkRecoveryComponents(
        [...link.keys()].filter(inside),
        (other: number): number[] => [...link.get(other)!].filter(inside),
      ).length;
    }
    const lower: number = components(true),
      upper: number = components(false);
    const { kind, ends }: IRecoveryVertexLink<number> = classifyRecoveryVertexLink(
      link,
    );
    const manifold: boolean = kind === "circle",
      border: boolean = kind === "path";
    const flat: boolean = [...link.keys()].some(
      (other: number): boolean => heights[other] === level,
    );
    if (
      lower === 1 &&
      upper === 1 &&
      !flat &&
      !invalidStars.has(vertex) &&
      !invalidAliases.has(vertex) &&
      border
    ) {
      const opposite: boolean =
        (heights[ends[0]!]! < level && heights[ends[1]!]! > level) ||
        (heights[ends[0]!]! > level && heights[ends[1]!]! < level);
      const incidence: boolean =
        opposite &&
        [...link.keys()].every((other: number): boolean => {
          const radial: ICriticalRadial | undefined = radialEdges.get(
            keyRecoveryMeshEdge(vertex, other),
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
    // Every edge that leaves the plane then has one curve through it, and every
    // sheet at the vertex reaches the plane, so none adds a curve of one point.
    const planar: boolean =
      !manifold &&
      !border &&
      !invalidStars.has(vertex) &&
      !invalidAliases.has(vertex) &&
      [...link.keys()].every((other: number): boolean =>
        heights[other] === level || radialEdges.get(keyRecoveryMeshEdge(vertex, other))!.uses <= 2,
      ) &&
      walkRecoveryComponents(link.keys(), (other: number): Iterable<number> => link.get(other)!).every(
        (sheet: number[]): boolean =>
          sheet.some((other: number): boolean => heights[other] <= level) &&
          sheet.some((other: number): boolean => heights[other] >= level),
      );
    if (lower !== 1 || upper !== 1 || !manifold)
      events.push({
        vertex,
        level,
        p: skin.vertices[vertex],
        lower,
        upper,
        flat,
        manifold,
        border,
        planar,
      });
  }
  return events.sort(
    (
      a: IAutoMovieMeshCriticalVertex,
      b: IAutoMovieMeshCriticalVertex,
    ): number => a.level - b.level || a.vertex - b.vertex,
  );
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
