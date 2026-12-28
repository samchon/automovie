import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieFluidState,
  IAutoMovieFluidSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFluidSurfaceCell } from "./IFluidSurfaceCell";
import type { IFluidSurfaceGrid } from "./IFluidSurfaceGrid";

/**
 * Draw every wet cell and average its samples onto its incident vertices.
 *
 * VTK's vtkCellDataToPointData averages the cells using a point. Here only the
 * wet nonsolid cells own faces, so dry cells and solid obstacles contribute no
 * bed heights or flow to the drawn surface.
 *
 * Because all vertices lie on a uniform `(cellX, cellZ)` lattice, the exact
 * area-weighted vertex normals follow directly from the corner height
 * differences of each wet cell without general mesh cross products.
 *
 * @see https://vtk.org/doc/nightly/release/9.4/html/classvtkCellDataToPointData.html
 */
export function sampleFluidSurfaceGrid(
  grid: IFluidSurfaceGrid,
  state: IAutoMovieFluidState,
): IAutoMovieFluidSurface {
  const { originY, cellX, cellZ, bed, dry, cells }: IFluidSurfaceGrid = grid;
  const { depth, velocityX, velocityZ }: IAutoMovieFluidState = state;
  const positions: number[] = grid.positions.slice();
  const vertexCount: number = positions.length / 3;
  const flow: number[] = new Array<number>(grid.uvs.length).fill(0);
  const contributions: Uint8Array = new Uint8Array(vertexCount);
  const indices: number[] = [];
  const wetCells: IFluidSurfaceCell[] = [];
  for (const cell of cells) {
    const { index, corners, westFace, northFace } = cell;
    if (depth[index]! <= dry) continue;
    wetCells.push(cell);
    const [sw, se, nw, ne]: typeof corners = corners;
    indices.push(sw, nw, se, se, nw, ne);
    const height: number = bed[index]! + depth[index]!;
    const xFlow: number = (velocityX[westFace]! + velocityX[westFace + 1]!) / 2;
    const zFlow: number = (velocityZ[index]! + velocityZ[northFace]!) / 2;
    for (const corner of corners) {
      ++contributions[corner]!;
      positions[corner * 3 + 1] += height;
      flow[corner * 2] += xFlow;
      flow[corner * 2 + 1] += zFlow;
    }
  }

  const low: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const high: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (let index: number = 0; index < vertexCount; ++index) {
    const at: number = index * 3;
    const count: number = contributions[index]!;
    if (count === 0) {
      positions[at + 1] = originY;
      continue;
    }
    const x: number = positions[at]!;
    const y: number = originY + positions[at + 1]! / count;
    const z: number = positions[at + 2]!;
    positions[at + 1] = y;
    flow[index * 2] /= count;
    flow[index * 2 + 1] /= count;
    if (x < low.x) low.x = x;
    if (y < low.y) low.y = y;
    if (z < low.z) low.z = z;
    if (x > high.x) high.x = x;
    if (y > high.y) high.y = y;
    if (z > high.z) high.z = z;
  }

  // Exact area-weighted normals of the two right-angled lattice triangles
  // (sw, nw, se) and (se, nw, ne) using cellX, cellZ and corner heights.
  const normals: number[] = new Array<number>(positions.length).fill(0);
  const cellArea: number = cellX * cellZ;
  for (let i: number = 0; i < wetCells.length; ++i) {
    const [sw, se, nw, ne] = wetCells[i]!.corners;
    const sw3: number = sw * 3;
    const se3: number = se * 3;
    const nw3: number = nw * 3;
    const ne3: number = ne * 3;
    const ySw: number = positions[sw3 + 1]!;
    const ySe: number = positions[se3 + 1]!;
    const yNw: number = positions[nw3 + 1]!;
    const yNe: number = positions[ne3 + 1]!;

    // Triangle (sw, nw, se): (nw - sw) x (se - sw) = (-dz*(ySe - ySw), dx*dz, -dx*(yNw - ySw))
    const n1x: number = -cellZ * (ySe - ySw);
    const n1z: number = -cellX * (yNw - ySw);
    normals[sw3] += n1x;
    normals[sw3 + 1] += cellArea;
    normals[sw3 + 2] += n1z;
    normals[nw3] += n1x;
    normals[nw3 + 1] += cellArea;
    normals[nw3 + 2] += n1z;
    normals[se3] += n1x;
    normals[se3 + 1] += cellArea;
    normals[se3 + 2] += n1z;

    // Triangle (se, nw, ne): (nw - se) x (ne - se) = (-dz*(yNe - yNw), dx*dz, -dx*(yNe - ySe))
    const n2x: number = -cellZ * (yNe - yNw);
    const n2z: number = -cellX * (yNe - ySe);
    normals[se3] += n2x;
    normals[se3 + 1] += cellArea;
    normals[se3 + 2] += n2z;
    normals[nw3] += n2x;
    normals[nw3 + 1] += cellArea;
    normals[nw3 + 2] += n2z;
    normals[ne3] += n2x;
    normals[ne3 + 1] += cellArea;
    normals[ne3 + 2] += n2z;
  }

  for (let index: number = 0; index < vertexCount; ++index) {
    const at: number = index * 3;
    if (contributions[index] === 0) {
      normals[at + 1] = 1;
      continue;
    }
    const nx: number = normals[at]!;
    const ny: number = normals[at + 1]!;
    const nz: number = normals[at + 2]!;
    const length: number = AutoMovieGeometryMath.hypot(nx, ny, nz);
    if (length === 0) {
      normals[at] = 0;
      normals[at + 1] = 1;
      normals[at + 2] = 0;
    } else {
      normals[at] = nx / length;
      normals[at + 1] = ny / length;
      normals[at + 2] = nz / length;
    }
  }

  return {
    domain: grid.domain,
    step: state.step,
    mesh: {
      positions,
      normals,
      uvs: grid.uvs.slice(),
      indices,
      skin: null,
    },
    bounds: indices.length === 0 ? null : { min: low, max: high },
    flow,
  };
}
