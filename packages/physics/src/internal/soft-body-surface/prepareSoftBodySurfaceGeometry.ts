import type {
  IAutoMovieGarmentTopology,
  IAutoMovieMeshPhysicalSource,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodySurface,
  IAutoMovieSoftBodySurfaceGeometry,
  IAutoMovieVector2,
} from "@automovie/interface";

import {
  softBodyParticleCount,
} from "../soft-body-lattice/softBodyParticleCount";
import {
  softBodyTriangleIndices,
} from "../soft-body-lattice/softBodyTriangleIndices";
import type {
  ISoftBodySurfaceGeometryHigh,
} from "./ISoftBodySurfaceGeometryHigh";
import type {
  ISoftBodySurfaceGeometryLow,
} from "./ISoftBodySurfaceGeometryLow";

/**
 * Prepare fresh mesh arrays from a solved particle field.
 *
 * Two fixed triangles cover each lattice quad. An indexed cloth keeps its
 * authored triangles and UVs. Zero accumulated normals use +Y. Bounds
 * include indexed triangle vertices; a cord with no quads returns null bounds.
 */
export function prepareSoftBodySurfaceGeometry(
  domain: IAutoMovieSoftBodySurfaceGeometry.IProps["domain"] |
    IAutoMovieGarmentTopology & { readonly id: string },
): (
  state: IAutoMovieSoftBodySurfaceGeometry.IProps["state"],
) => IAutoMovieSoftBodySurface {
  const count: number = "particles" in domain
    ? domain.masses.length
    : softBodyParticleCount(domain);
  const draw: number[] | null = "particles" in domain
    ? domain.particles.slice()
    : null;
  const id: string = domain.id;
  let uvs: number[];
  let indices: number[];
  if ("lattice" in domain) {
    const { columns, rows }: IAutoMovieSoftBodyDomain["lattice"] = domain.lattice;
    uvs = [];
    for (let row: number = 0; row < rows; ++row)
      for (let column: number = 0; column < columns; ++column)
        uvs.push(
          columns > 1 ? column / (columns - 1) : 0,
          rows > 1 ? row / (rows - 1) : 0,
        );
    indices = softBodyTriangleIndices(columns, rows);
  } else if ("particles" in domain) {
    uvs = domain.flat.flatMap((p: IAutoMovieVector2): number[] => [p.x, p.y]);
    indices = domain.indices.slice();
  } else {
    uvs = domain.uvs?.slice() ?? new Array<number>(2 * count).fill(0);
    indices = domain.indices.slice();
  }
  // Shared particles contribute one normal across distinct UV charts.
  const physical: number[] = draw
    ? indices.map((i: number): number => draw[i]!)
    : indices;
  const triangles: [number, number, number][] = [];
  for (let at: number = 0; at < indices.length; at += 3)
    triangles.push([
      physical[at]! * 3,
      physical[at + 1]! * 3,
      physical[at + 2]! * 3,
    ]);
  const bounded: number[] = [...new Set(physical)].map(
    (vertex: number): number => vertex * 3,
  );

  function expand(values: number[]): number[] {
    if (draw === null) return values;
    const out: number[] = [];
    for (const p of draw)
      out.push(values[3 * p]!, values[3 * p + 1]!, values[3 * p + 2]!);
    return out;
  }

  return (
    state: IAutoMovieSoftBodySurfaceGeometry.IProps["state"],
  ): IAutoMovieSoftBodySurface => {
    const positions: number[] = draw
      ? state.positions
      : state.positions.slice();
    const accumulated: Float64Array<ArrayBuffer> = new Float64Array(count * 3);
    for (const triangle of triangles) {
      const [a, b, c]: [number, number, number] = triangle;
      const ux: number = positions[b] - positions[a];
      const uy: number = positions[b + 1] - positions[a + 1];
      const uz: number = positions[b + 2] - positions[a + 2];
      const vx: number = positions[c] - positions[a];
      const vy: number = positions[c + 1] - positions[a + 1];
      const vz: number = positions[c + 2] - positions[a + 2];
      const nx: number = uy * vz - uz * vy;
      const ny: number = uz * vx - ux * vz;
      const nz: number = ux * vy - uy * vx;
      for (const base of triangle) {
        accumulated[base] += nx;
        accumulated[base + 1] += ny;
        accumulated[base + 2] += nz;
      }
    }
    const normals: number[] = [];
    for (let vertex: number = 0; vertex < count; ++vertex) {
      const nx: number = accumulated[vertex * 3];
      const ny: number = accumulated[vertex * 3 + 1];
      const nz: number = accumulated[vertex * 3 + 2];
      const length: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (length === 0) normals.push(0, 1, 0);
      else normals.push(nx / length, ny / length, nz / length);
    }

    const low: ISoftBodySurfaceGeometryLow = {
      x: Infinity,
      y: Infinity,
      z: Infinity,
    };
    const high: ISoftBodySurfaceGeometryHigh = {
      x: -Infinity,
      y: -Infinity,
      z: -Infinity,
    };
    for (const base of bounded) {
      const x: number = positions[base];
      const y: number = positions[base + 1];
      const z: number = positions[base + 2];
      low.x = Math.min(low.x, x);
      low.y = Math.min(low.y, y);
      low.z = Math.min(low.z, z);
      high.x = Math.max(high.x, x);
      high.y = Math.max(high.y, y);
      high.z = Math.max(high.z, z);
    }

    return {
      domain: id,
      step: state.step,
      mesh: {
        positions: expand(positions),
        normals: expand(normals),
        ...(draw ? {
          physicalVertices: {
            sources: Array.from({ length: count }, (
              _: unknown,
              particle: number,
            ): IAutoMovieMeshPhysicalSource =>
              ({ domain: id, id: particle })),
            vertices: draw.slice(),
          },
        } : {}),
        uvs: [...uvs],
        indices: [...indices],
        skin: null,
      },
      bounds: indices.length === 0 ? null : { min: low, max: high },
    };
  };
}
