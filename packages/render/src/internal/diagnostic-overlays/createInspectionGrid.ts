import type { IAutoMovieInspectionGrid } from "@automovie/interface";
import * as THREE from "three";

import { markSceneHelper } from "../render-modes/markSceneHelper";
import { FLOOR_ORDER } from "./FLOOR_ORDER";
import { GRID_FRAGMENT } from "./GRID_FRAGMENT";
import { GRID_VERTEX } from "./GRID_VERTEX";
import type { IBuildInspectionMarksOptions } from "./IBuildInspectionMarksOptions";
import type { IInspectionGridPlane } from "./IInspectionGridPlane";
import { spanGridLines } from "./spanGridLines";

/**
 * Draw a metre grid as one plane whose shader finds the lines, so a grid of any
 * extent and step costs the same.
 *
 * Lines and axes take a colour each, and null leaves them out. The plane is
 * unlit, drawn from both sides over coplanar floor geometry and hidden by
 * anything standing on it, except with `xray`.
 *
 * Line numbers are exact 32-bit floats up to `2^23`. A step so fine that the
 * rectangle holds larger ones is below the resolution of its own coordinates,
 * and its tenfold is drawn instead.
 */
export function createInspectionGrid(
  grid: IAutoMovieInspectionGrid,
  colors: { line: number | null; axis: number | null },
  options: IBuildInspectionMarksOptions,
): IInspectionGridPlane {
  let step: number = grid.step;
  while (
    Math.max(
      Math.abs(grid.min.x),
      Math.abs(grid.min.z),
      Math.abs(grid.max.x),
      Math.abs(grid.max.z),
    ) /
      step >
    2 ** 23
  )
    step *= 10;
  const centre: THREE.Vector3 = new THREE.Vector3(
    (grid.min.x + grid.max.x) / 2,
    grid.y,
    (grid.min.z + grid.max.z) / 2,
  );
  const uniforms = {
    gridStep: { value: step },
    gridStroke: { value: options.stroke },
    gridOffset: { value: new THREE.Vector2() },
    gridOrigin: { value: [0, 0] },
    gridFirst: { value: new THREE.Vector2() },
    gridLast: { value: new THREE.Vector2() },
    gridMin: { value: new THREE.Vector2() },
    gridMax: { value: new THREE.Vector2() },
    lineColor: { value: new THREE.Color(colors.line ?? 0) },
    axisColor: { value: new THREE.Color(colors.axis ?? 0) },
    gridShown: {
      value: new THREE.Vector2(
        colors.line === null ? 0 : 1,
        colors.axis === null ? 0 : 1,
      ),
    },
  };
  const geometry: THREE.PlaneGeometry = new THREE.PlaneGeometry(
    grid.max.x - grid.min.x,
    grid.max.z - grid.min.z,
  );
  geometry.rotateX(-Math.PI / 2);
  const material: THREE.ShaderMaterial = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: GRID_VERTEX,
    fragmentShader: GRID_FRAGMENT,
    clipping: true,
    transparent: true,
    depthTest: !options.xray,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -4,
    toneMapped: false,
  });
  const mesh: IInspectionGridPlane["object"] = new THREE.Mesh(
    geometry,
    material,
  );
  mesh.name = "grid";
  mesh.position.copy(centre);
  // Over an underlay, which lies in the same floor, and before all transparent
  // things that stand on the floor.
  mesh.renderOrder = options.xray ? Number.MAX_SAFE_INTEGER : FLOOR_ORDER.grid;
  mesh.frustumCulled = false;
  mesh.raycast = (): void => {};
  markSceneHelper(mesh);
  mesh.updateMatrixWorld();

  const eye: THREE.Vector3 = new THREE.Vector3();
  const spans = {
    x: spanGridLines(grid.min.x, grid.max.x, step),
    z: spanGridLines(grid.min.z, grid.max.z, step),
  };
  mesh.onBeforeRender = (
    _renderer: THREE.WebGLRenderer,
    _scene: THREE.Scene,
    camera: THREE.Camera,
  ): void => {
    eye.setFromMatrixPosition(camera.matrixWorld);
    mesh.worldToLocal(eye).add(centre);
    for (const [index, axis] of (["x", "z"] as const).entries()) {
      const { first, last }: ReturnType<typeof spanGridLines> = spans[axis];
      const origin: number = Math.min(
        Math.max(Math.round(eye[axis] / step), first),
        last,
      );
      uniforms.gridOrigin.value[index] = origin;
      uniforms.gridFirst.value.setComponent(index, first - origin);
      uniforms.gridLast.value.setComponent(index, last - origin);
      uniforms.gridMin.value.setComponent(
        index,
        grid.min[axis] - origin * step,
      );
      uniforms.gridMax.value.setComponent(
        index,
        grid.max[axis] - origin * step,
      );
      uniforms.gridOffset.value.setComponent(
        index,
        centre[axis] - origin * step,
      );
    }
    material.uniformsNeedUpdate = true;
  };
  return {
    object: mesh,
    dispose: (): void => {
      geometry.dispose();
      material.dispose();
    },
  };
}
