import type { AutoMovieGeometryGroundImprint } from "@automovie/geometry";
import type { IAutoMovieMotionGround } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderGroundImprintObject } from "../../scene/mesh/IAutoMovieRenderGroundImprintObject";
import type { IAutoMovieRenderPrepareGroundImprintProps } from "../../scene/mesh/IAutoMovieRenderPrepareGroundImprintProps";
import { setDrawFault } from "../draw-faults/setDrawFault";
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
  return {
    mesh,
    apply(seconds: number): number {
      if (disposed) throw new Error("Ground imprint was disposed");
      const count: number = countStarted(starts, seconds);
      if (count === shown) return count;
      let x0: number = 0, x1: number = columns - 1;
      let z0: number = 0, z1: number = rows - 1;
      const partial: boolean = shown >= 0 && extents !== undefined;
      if (partial && extents !== undefined) {
        x0 = columns;
        z0 = rows;
        x1 = -1;
        z1 = -1;
        // Seeking backwards undoes the same prints. Include a column on each
        // side for bilinear reads when a product rounds off the lattice.
        for (let i: number = Math.min(shown, count); i < Math.max(shown, count); ++i) {
          const area = extents[i]!;
          x0 = Math.min(x0, Math.max(0, area.minX - left - 1));
          x1 = Math.max(x1, Math.min(columns - 1, area.maxX - left + 1));
          z0 = Math.min(z0, Math.max(0, area.minZ - near - 1));
          z1 = Math.max(z1, Math.min(rows - 1, area.maxZ - near + 1));
        }
      }
      const ground: IAutoMovieMotionGround = imprint.at(seconds);
      let changed: boolean = geometry.attributes.normal === undefined;
      for (let row: number = z0; row <= z1; ++row)
        for (let col: number = x0; col <= x1; ++col) {
          const at: number = row * columns + col;
          const y: number = Math.fround(ground.height(plan[at * 2]!, plan[at * 2 + 1]!));
          if (positions[at * 3 + 1] === y) continue;
          positions[at * 3 + 1] = y;
          changed = true;
        }
      shown = count;
      if (changed) {
        position.needsUpdate = true;
        if (partial && (x1 - x0 + 1) * (z1 - z0 + 1) < columns * rows)
          updateGroundNormals(geometry, columns, rows, x0, x1, z0, z1);
        else geometry.computeVertexNormals();
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
      }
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
