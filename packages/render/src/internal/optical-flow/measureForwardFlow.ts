import * as THREE from "three";

import { setPlainRendererState } from "../raster-processing/setPlainRendererState";
import type { IPrimaryFailure } from "../render-modes/IPrimaryFailure";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { FLOW_TEXTURE_SIZE } from "./FLOW_TEXTURE_SIZE";
import { FLOW_UNKNOWN } from "./FLOW_UNKNOWN";
import type { IFlowFrame } from "./IFlowFrame";
import type { IFlowState } from "./IFlowState";
import type { IFlowSurface } from "./IFlowSurface";
import { matchFlowSurfaces } from "./matchFlowSurfaces";
import { standInForMesh } from "./standInForMesh";

/**
 * The forward optical flow from one placed second to the next: for every pixel
 * of `now`, how far in pixels the surface point its centre shows moves on
 * screen by `next`, `x` right and `y` down, interleaved per pixel in raster
 * order, as the Middlebury `.flo` format stores it.
 *
 * Where no flow is known both components are {@link FLOW_UNKNOWN}, never a
 * filled value: a pixel that shows nothing, a mesh or a copy that `next` does
 * not draw or that was cut anew, a cut to another shot, and what
 * `makeFlowMaterial` finds to have left the view, turned away or been hidden.
 *
 * Both frames are of the same state, and `next` is the second the scene stands
 * at.
 */
export function measureForwardFlow(
  state: IFlowState,
  renderer: THREE.WebGLRenderer,
  now: IFlowFrame,
  next: IFlowFrame,
): Float32Array {
  const { width, height }: IFlowFrame = now;
  const flow: Float32Array = new Float32Array(width * height * 2).fill(
    FLOW_UNKNOWN,
  );
  if (now.shot !== next.shot || next.width !== width || next.height !== height)
    return flow;
  const { firsts, rows }: ReturnType<typeof matchFlowSurfaces> = matchFlowSurfaces(
    now,
    next,
  );
  if (rows.length === 0) return flow;

  const lines: number = Math.ceil(rows.length / 4 / FLOW_TEXTURE_SIZE);
  if (
    state.table === undefined ||
    state.tableData === undefined ||
    state.table.image.height < lines
  ) {
    state.table?.dispose();
    const cells: Float32Array<ArrayBuffer> = new Float32Array(
      lines * FLOW_TEXTURE_SIZE * 4,
    );
    state.tableData = cells;
    state.table = new THREE.DataTexture(
      cells,
      FLOW_TEXTURE_SIZE,
      lines,
      THREE.RGBAFormat,
      THREE.FloatType,
    );
  }
  state.tableData.set(rows);
  state.table.needsUpdate = true;
  const table: THREE.DataTexture = state.table;
  const stage: THREE.Scene = new THREE.Scene();
  stage.matrixWorldAutoUpdate = false;
  const drawn: Map<THREE.Object3D, { surface: IFlowSurface; first: number }> = new Map();
  for (const [index, surface] of now.surfaces.entries()) {
    const first: number = firsts[index]!;
    if (first < 0) continue;
    const materials: THREE.ShaderMaterial | THREE.ShaderMaterial[] = Array.isArray(
      surface.mesh.material,
    )
      ? surface.mesh.material.map(shownSides)
      : shownSides(surface.mesh.material);
    const body: THREE.Object3D = standInForMesh(surface.mesh, materials, {
      points: false,
      copies: surface.copies,
    });
    drawn.set(body, { surface, first });
    stage.children.push(body);
  }
  function shownSides(material: THREE.Material): THREE.ShaderMaterial {
    return material.side === THREE.DoubleSide
      ? state.pair.double
      : state.pair.single;
  }
  for (const material of [state.pair.single, state.pair.double]) {
    const { uniforms }: THREE.ShaderMaterial = material;
    uniforms.tNow!.value = now.targets.vertices.texture;
    uniforms.tNext!.value = next.targets.vertices.texture;
    uniforms.tBodyNow!.value = now.targets.bodies.texture;
    uniforms.tBodyNext!.value = next.targets.bodies.texture;
    uniforms.tRows!.value = table;
    uniforms.uAwayNow!.value = now.away;
    uniforms.uAwayNext!.value = next.away;
    uniforms.uRaster!.value.set(width, height);
    uniforms.uFloor!.value = next.floor;
    material.onBeforeRender = (
      _gl,
      _scene,
      _camera,
      _geometry,
      object,
    ): void => {
      const { surface, first }: { surface: IFlowSurface; first: number } = drawn.get(object)!;
      uniforms.uFlowFirst!.value = first;
      uniforms.uFlowOffset!.value = surface.offset;
      uniforms.uFlowVertices!.value = surface.vertices;
      uniforms.uFlowBody!.value = surface.body;
      material.uniformsNeedUpdate = true;
    };
  }

  const readLength: number = width * height * 4;
  if (state.read === undefined || state.read.length < readLength)
    state.read = new Float32Array(readLength);
  const read: Float32Array =
    state.read.length === readLength
      ? state.read
      : state.read.subarray(0, readLength);
  const restore: () => void = setPlainRendererState(renderer, 0);
  let primary: IPrimaryFailure | undefined;
  try {
    state.flow.setSize(width, height);
    renderer.setRenderTarget(state.flow);
    renderer.render(stage, next.camera);
    renderer.readRenderTargetPixels(state.flow, 0, 0, width, height, read);
  } catch (error) {
    primary = { error };
  }
  const operations: (() => void)[] = [restore];
  if (primary !== undefined) restoreRenderModeState(operations, primary);
  else restoreRenderModeState(operations);

  // The pixels come from the bottom row up.
  for (let y: number = 0; y < height; ++y)
    for (let x: number = 0; x < width; ++x) {
      const from: number = ((height - 1 - y) * width + x) * 4;
      if (read[from + 3] !== 1) continue;
      const to: number = (y * width + x) * 2;
      flow[to] = read[from]!;
      flow[to + 1] = read[from + 1]!;
    }
  return flow;
}
