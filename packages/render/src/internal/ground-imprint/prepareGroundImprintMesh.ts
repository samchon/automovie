import type { AutoMovieGeometryGroundImprint } from "@automovie/geometry";
import type { IAutoMovieMotionGround } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderGroundImprintObject } from "../../scene/mesh/IAutoMovieRenderGroundImprintObject";
import type { IAutoMovieRenderPrepareGroundImprintProps } from "../../scene/mesh/IAutoMovieRenderPrepareGroundImprintProps";

/**
 * Build the ground mesh over a rectangle of an imprint's sample grid and the
 * reader that shows it at a film second.
 *
 * Grid coordinates are admitted as the imprint admits a press outline: a side
 * is `round(side / spacing)` columns from world zero only when that many
 * spacings give the side back exactly, and each vertex stands at its column
 * times the spacing, the plan point the imprint lowers.
 */
export function prepareGroundImprintMesh(
  props: IAutoMovieRenderPrepareGroundImprintProps,
): IAutoMovieRenderGroundImprintObject {
  const { imprint, spacing, bounds, material } = props;
  const validSpacing: boolean = spacing > 0;
  if (!validSpacing)
    throw new Error(`Ground imprint spacing ${spacing} is not a positive length`);
  const column = (side: number, name: keyof typeof bounds): number => {
    const index: number = Math.round(side / spacing);
    if (!Number.isSafeInteger(index) || index * spacing !== side)
      throw new Error(
        `Ground imprint bound ${name} ${side} is not a whole number of the spacing ${spacing} from world zero`,
      );
    return index;
  };
  const left: number = column(bounds.minX, "minX");
  const right: number = column(bounds.maxX, "maxX");
  const near: number = column(bounds.minZ, "minZ");
  const far: number = column(bounds.maxZ, "maxZ");
  if (right <= left || far <= near)
    throw new Error("Ground imprint bounds span no cell");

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

  // Print start seconds, ascending, for counting the prints shown at a second.
  const starts: number[] = imprint.prints
    .map((print: AutoMovieGeometryGroundImprint.IPrint): number => print.time)
    .sort((x: number, y: number): number => x - y);
  let shown: number = -1;
  let disposed: boolean = false;
  return {
    mesh,
    apply(seconds: number): number {
      if (disposed) throw new Error("Ground imprint was disposed");
      const count: number = countStarted(starts, seconds);
      if (count === shown) return count;
      shown = count;
      const ground: IAutoMovieMotionGround = imprint.at(seconds);
      // Compared with the stored binary32 heights, so an unchanged surface
      // uploads nothing; the first draw always shades.
      let changed: boolean = geometry.attributes.normal === undefined;
      for (let at: number = 0; at < columns * rows; ++at) {
        const y: number = Math.fround(
          ground.height(plan[at * 2]!, plan[at * 2 + 1]!),
        );
        if (positions[at * 3 + 1] === y) continue;
        positions[at * 3 + 1] = y;
        changed = true;
      }
      if (changed) {
        position.needsUpdate = true;
        geometry.computeVertexNormals();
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
