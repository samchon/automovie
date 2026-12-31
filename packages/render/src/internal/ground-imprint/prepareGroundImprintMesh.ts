import type { AutoMovieGeometryGroundImprint } from "@automovie/geometry";
import type { IAutoMovieMotionGround } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderGroundImprintObject } from "../../scene/mesh/IAutoMovieRenderGroundImprintObject";
import type { IAutoMovieRenderPrepareGroundImprintProps } from "../../scene/mesh/IAutoMovieRenderPrepareGroundImprintProps";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { mergeAttributeUpdateRanges } from "../surface-marks/mergeAttributeUpdateRanges";
import { updateGroundNormals } from "./updateGroundNormals";

/**
 * Build the ground mesh over a rectangle of an imprint's sample grid and the
 * reader that shows it at a film second.
 *
 * Each vertex stands at a whole number of spacings from world zero, the plan
 * point the imprint lowers. A side between two of them is drawn out to the next
 * one, and the mesh names it as a fault. A side is on the grid when both are
 * the same place as drawn, in single precision.
 */
export function prepareGroundImprintMesh(
  props: IAutoMovieRenderPrepareGroundImprintProps,
): IAutoMovieRenderGroundImprintObject {
  const { imprint, spacing, bounds, material } = props;
  if (spacing <= 0)
    throw new Error(`Ground imprint spacing ${spacing} is not a positive length`);
  if (
    Math.fround(bounds.maxX) <= Math.fround(bounds.minX) ||
    Math.fround(bounds.maxZ) <= Math.fround(bounds.minZ)
  )
    throw new Error("Ground imprint bounds span no cell");
  const moved: string[] = [];
  function column(
    name: keyof typeof bounds,
    outward: (value: number) => number,
  ): number {
    const side: number = bounds[name];
    const nearest: number = Math.round(side / spacing);
    if (Math.fround(nearest * spacing) === Math.fround(side)) return nearest;
    const index: number = outward(side / spacing);
    moved.push(`${name} ${side} to ${index * spacing}`);
    return index;
  }
  const left: number = column("minX", Math.floor);
  const right: number = column("maxX", Math.ceil);
  const near: number = column("minZ", Math.floor);
  const far: number = column("maxZ", Math.ceil);

  const columns: number = right - left + 1;
  const rows: number = far - near + 1;
  const plan: Float64Array = new Float64Array(columns * rows * 2);
  const positions: Float32Array = new Float32Array(columns * rows * 3);
  for (let row: number = 0; row < rows; ++row)
    for (let col: number = 0; col < columns; ++col) {
      const at: number = row * columns + col;
      plan[at * 2] = (left + col) * spacing;
      plan[at * 2 + 1] = (near + row) * spacing;
      positions[at * 3] = plan[at * 2]!;
      positions[at * 3 + 2] = plan[at * 2 + 1]!;
    }
  // Two triangles a cell, wound so their faces look up +Y.
  const index: number[] = [];
  for (let row: number = 0; row + 1 < rows; ++row)
    for (let col: number = 0; col + 1 < columns; ++col) {
      const a: number = row * columns + col;
      const b: number = a + 1;
      const c: number = a + columns;
      const d: number = c + 1;
      index.push(a, c, b, b, c, d);
    }
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  const position: THREE.BufferAttribute = new THREE.BufferAttribute(
    positions,
    3,
  );
  let positionFullPending: boolean = true;
  let normalFullPending: boolean = true;
  let normalHooked: boolean = false;
  position.onUpload((): void => {
    position.clearUpdateRanges();
    positionFullPending = false;
  });
  geometry.setAttribute("position", position);
  geometry.setIndex(index);
  const mesh: THREE.Mesh = new THREE.Mesh(geometry, material);
  mesh.name = "ground-imprint";
  mesh.receiveShadow = true;
  if (moved.length !== 0)
    setDrawFault(mesh, {
      code: "ground-imprint-bounds",
      category: "warning",
      message: `The pressed ground is drawn to whole spacings of ${spacing} m from world zero: ${moved.join(", ")}.`,
    });

  // Print start seconds, ascending, for counting the prints shown at a second.
  const starts: number[] = imprint.prints
    .map((print: AutoMovieGeometryGroundImprint.IPrint): number => print.time)
    .sort((x: number, y: number): number => x - y);
  const extents = imprint.affected?.spacing === spacing &&
    imprint.affected.bounds.length === starts.length &&
    imprint.prints.every((print, i) => print.time === starts[i])
    ? imprint.affected.bounds
    : undefined;
  let shown: number = -1;
  let disposed: boolean = false;
  // Exact incremental Y-bounds and bounding-sphere witnesses over the fixed XZ lattice.
  let hasBounds: boolean = false;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minYCount: number = 0;
  let maxYCount: number = 0;
  let centerX: number = 0;
  let centerY: number = 0;
  let centerZ: number = 0;
  let maxRadiusSq: number = 0;
  let maxRadiusCount: number = 0;
  const vertexCount: number = columns * rows;

  function recomputeBounds(): void {
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const box: THREE.Box3 | null = geometry.boundingBox;
    const sphere: THREE.Sphere | null = geometry.boundingSphere;
    if (box === null || sphere === null || vertexCount === 0) {
      hasBounds = false;
      return;
    }
    minY = box.min.y;
    maxY = box.max.y;
    centerX = sphere.center.x;
    centerY = sphere.center.y;
    centerZ = sphere.center.z;
    minYCount = 0;
    maxYCount = 0;
    maxRadiusSq = 0;
    maxRadiusCount = 0;
    for (let v: number = 0; v < vertexCount; ++v) {
      const o: number = v * 3;
      const x: number = positions[o]!;
      const y: number = positions[o + 1]!;
      const z: number = positions[o + 2]!;
      if (y === minY) ++minYCount;
      if (y === maxY) ++maxYCount;
      const dx: number = x - centerX;
      const dy: number = y - centerY;
      const dz: number = z - centerZ;
      const dSq: number = dx * dx + dy * dy + dz * dz;
      if (dSq > maxRadiusSq) {
        maxRadiusSq = dSq;
        maxRadiusCount = 1;
      } else if (dSq === maxRadiusSq) {
        ++maxRadiusCount;
      }
    }
    hasBounds = true;
  }
  return {
    mesh,
    apply(seconds: number): number {
      if (disposed) throw new Error("Ground imprint was disposed");
      const count: number = countStarted(starts, seconds);
      if (count === shown) return count;
      const areas: AutoMovieGeometryGroundImprint.IExtent[] = [];
      if (shown < 0 || !extents)
        areas.push({ minX: 0, maxX: columns - 1, minZ: 0, maxZ: rows - 1 });
      else {
        // A backward seek undoes the same prints. Include a column on
        // either side where the product rounds off the lattice.
        for (
          let i: number = Math.min(shown, count);
          i < Math.max(shown, count);
          ++i
        ) {
          const area = extents[i]!;
          const minX: number = Math.max(0, area.minX - left - 1);
          const maxX: number = Math.min(columns - 1, area.maxX - left + 1);
          const minZ: number = Math.max(0, area.minZ - near - 1);
          const maxZ: number = Math.min(rows - 1, area.maxZ - near + 1);
          if (minX <= maxX && minZ <= maxZ)
            areas.push({ minX, maxX, minZ, maxZ });
        }
      }
      if (areas.length) {
        const ground: IAutoMovieMotionGround = imprint.at(seconds);
        const changed: AutoMovieGeometryGroundImprint.IExtent[] = [];
        const movedVerts: number[] = [];
        const movedOldY: number[] = [];
        for (const area of joinAreas(areas)) {
          let dirty: boolean = geometry.attributes.normal === undefined;
          for (let row: number = area.minZ; row <= area.maxZ; ++row)
            for (let col: number = area.minX; col <= area.maxX; ++col) {
              const at: number = row * columns + col;
              const y: number = Math.fround(ground.height(plan[at * 2]!, plan[at * 2 + 1]!));
              const oldY: number = positions[at * 3 + 1]!;
              if (oldY === y) continue;
              if (hasBounds) {
                movedVerts.push(at);
                movedOldY.push(oldY);
              }
              positions[at * 3 + 1] = y;
              dirty = true;
            }
          if (dirty) changed.push(area);
        }
        if (changed.length) {
          const full: boolean = changed.some(
            ({ minX, maxX, minZ, maxZ }): boolean =>
              maxX - minX + 1 === columns && maxZ - minZ + 1 === rows,
          );
          if (full) {
            position.clearUpdateRanges();
            positionFullPending = true;
          } else if (!positionFullPending) {
            const posRanges: { readonly start: number; readonly count: number }[] = [];
            for (const { minX, maxX, minZ, maxZ } of changed)
              for (let row: number = minZ; row <= maxZ; ++row)
                posRanges.push({
                  start: (row * columns + minX) * 3,
                  count: (maxX - minX + 1) * 3,
                });
            mergeAttributeUpdateRanges(position, posRanges);
          }
          position.needsUpdate = true;
          // All the heights must be in place before the first adjacent normal.
          const normalRanges: { readonly start: number; readonly count: number }[] = [];
          for (const { minX, maxX, minZ, maxZ } of changed)
            if (maxX - minX + 1 === columns && maxZ - minZ + 1 === rows) {
              geometry.computeVertexNormals();
              const normal = geometry.getAttribute("normal") as THREE.BufferAttribute;
              if (!normalHooked) {
                normalHooked = true;
                normal.onUpload((): void => {
                  normal.clearUpdateRanges();
                  normalFullPending = false;
                });
              }
              normal.clearUpdateRanges();
              normalFullPending = true;
              normal.needsUpdate = true;
            } else {
              updateGroundNormals(geometry, columns, rows, minX, maxX, minZ, maxZ);
              if (!normalFullPending) {
                const leftCol: number = Math.max(0, minX - 1);
                const rightCol: number = Math.min(columns - 1, maxX + 1);
                const nearRow: number = Math.max(0, minZ - 1);
                const farRow: number = Math.min(rows - 1, maxZ + 1);
                for (let row: number = nearRow; row <= farRow; ++row)
                  normalRanges.push({
                    start: (row * columns + leftCol) * 3,
                    count: (rightCol - leftCol + 1) * 3,
                  });
              }
            }
          if (!normalFullPending && normalRanges.length > 0) {
            const normal = geometry.getAttribute("normal") as THREE.BufferAttribute;
            mergeAttributeUpdateRanges(normal, normalRanges);
          }
          if (!full && hasBounds && geometry.boundingBox !== null && geometry.boundingSphere !== null) {
            let boxChanged: boolean = false;
            let nextMinYC: number = minYCount;
            let nextMaxYC: number = maxYCount;
            for (let i: number = 0; i < movedVerts.length; ++i) {
              const at: number = movedVerts[i]!;
              const oldY: number = movedOldY[i]!;
              const newY: number = positions[at * 3 + 1]!;
              if (newY >= minY && newY <= maxY) {
                if (oldY === minY && newY > minY) --nextMinYC;
                else if (oldY > minY && newY === minY) ++nextMinYC;
                if (oldY === maxY && newY < maxY) --nextMaxYC;
                else if (oldY < maxY && newY === maxY) ++nextMaxYC;
              } else {
                boxChanged = true;
                break;
              }
            }
            if (!boxChanged && nextMinYC > 0 && nextMaxYC > 0) {
              let nextRadSq: number = maxRadiusSq;
              let nextRadCount: number = maxRadiusCount;
              for (let i: number = 0; i < movedVerts.length; ++i) {
                const at: number = movedVerts[i]!;
                const o: number = at * 3;
                const dx: number = positions[o]! - centerX;
                const dz: number = positions[o + 2]! - centerZ;
                const ody: number = movedOldY[i]! - centerY;
                const ndy: number = positions[o + 1]! - centerY;
                // Match Three's Vector3.distanceToSquared order ((dx^2 + dy^2) + dz^2) bit-for-bit.
                const dxSq: number = dx * dx;
                const dzSq: number = dz * dz;
                const oldSq: number = dxSq + ody * ody + dzSq;
                const newSq: number = dxSq + ndy * ndy + dzSq;
                if (newSq > nextRadSq) {
                  nextRadSq = newSq;
                  nextRadCount = 1;
                } else if (newSq === nextRadSq) {
                  if (oldSq !== nextRadSq) ++nextRadCount;
                } else if (oldSq === nextRadSq) {
                  --nextRadCount;
                }
              }
              if (nextRadCount > 0) {
                minYCount = nextMinYC;
                maxYCount = nextMaxYC;
                maxRadiusSq = nextRadSq;
                maxRadiusCount = nextRadCount;
                geometry.boundingSphere.radius = Math.sqrt(maxRadiusSq);
              } else {
                recomputeBounds();
              }
            } else {
              recomputeBounds();
            }
          } else {
            recomputeBounds();
          }
        }
      }
      shown = count;
      return count;
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      mesh.removeFromParent();
      geometry.dispose();
    },
  };
}

/** The number of ascending `starts` at or before `seconds`. */
function countStarted(starts: readonly number[], seconds: number): number {
  let low: number = 0;
  let high: number = starts.length;
  while (low < high) {
    const middle: number = (low + high) >>> 1;
    if (starts[middle]! <= seconds) low = middle + 1;
    else high = middle;
  }
  return low;
}

/** Merge covered spans per row. A diagonal line of prints never fills its bounding square. */
function joinAreas(
  areas: AutoMovieGeometryGroundImprint.IExtent[],
): readonly AutoMovieGeometryGroundImprint.IExtent[] {
  if (areas.length < 2) return areas;
  const lines = new Map<number, { minX: number; maxX: number }[]>();
  for (const area of areas.sort((a, b) => a.minX - b.minX)) {
    for (let row: number = area.minZ; row <= area.maxZ; ++row) {
      let spans = lines.get(row);
      if (!spans) {
        spans = [];
        lines.set(row, spans);
      }
      const last = spans.at(-1);
      if (last && area.minX <= last.maxX + 1)
        last.maxX = Math.max(last.maxX, area.maxX);
      else spans.push({ minX: area.minX, maxX: area.maxX });
    }
  }
  const joined: AutoMovieGeometryGroundImprint.IExtent[] = [];
  for (const [row, spans] of lines)
    for (const { minX, maxX } of spans)
      joined.push({ minX, maxX, minZ: row, maxZ: row });
  return joined;
}
