import * as THREE from "three";

import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { setPlainRendererState } from "../raster-processing/setPlainRendererState";
import type { IPrimaryFailure } from "../render-modes/IPrimaryFailure";
import { applyRenderMode } from "../render-modes/applyRenderMode";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { FLOW_TEXTURE_SIZE } from "./FLOW_TEXTURE_SIZE";
import type { IFlowFrame } from "./IFlowFrame";
import type { IFlowState } from "./IFlowState";
import type { IFlowSurface } from "./IFlowSurface";
import type { IFlowTargets } from "./IFlowTargets";
import { drawFlowVertices } from "./drawFlowVertices";
import { listFlowSurfaces } from "./listFlowSurfaces";

/**
 * Read a placed second for forward flow: which body each pixel shows how far
 * away, and where every vertex stands in the picture.
 *
 * Both are drawn, so whatever the GPU places is followed: instances, skins,
 * morphs and any bound deformation. The scene and the renderer are as before
 * when it returns or throws.
 *
 * @param props.kept The earlier second whose pictures are not to be drawn over.
 */
export function readFlowFrame(props: {
  readonly state: IFlowState;
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.Camera;
  readonly width: number;
  readonly height: number;
  readonly shot: string | null;
  readonly kept: IFlowFrame | undefined;
}): IFlowFrame {
  const { state, renderer, scene, camera, width, height }: typeof props = props;
  if (renderer.getContext().getExtension("EXT_color_buffer_float") === null)
    throw new Error(
      "Reading flow back needs EXT_color_buffer_float, which this WebGL2 context does not offer.",
    );
  const targets: IFlowTargets =
    props.kept?.targets === state.targets[0]
      ? state.targets[1]
      : state.targets[0];
  const side: number = Math.min(
    FLOW_TEXTURE_SIZE,
    renderer.capabilities.maxTextureSize,
  );
  const mode: ReturnType<typeof applyRenderMode> = applyRenderMode(
    scene,
    "outline",
  );
  let surfaces: IFlowSurface[] = [];
  let restore: (() => void) | undefined;
  let primary: IPrimaryFailure | undefined;
  try {
    restore = setPlainRendererState(renderer, 0);
    targets.bodies.setSize(width, height);
    renderer.setRenderTarget(targets.bodies);
    renderer.render(scene, camera);
    surfaces =
      listFlowSurfaces(state.topologies, scene, camera, side * FLOW_TEXTURE_SIZE);
    drawFlowVertices(
      state.places,
      state.deformationIds,
      targets.vertices,
      renderer,
      camera,
      surfaces,
    );
  } catch (error) {
    primary = { error };
  }
  const operations: (() => void)[] = [
    restore ?? ((): void => {}),
    mode.restore,
  ];
  if (primary !== undefined) restoreRenderModeState(operations, primary);
  else restoreRenderModeState(operations);

  for (const { mesh, vertices, copies, offset } of surfaces)
    if (offset >= 0) clearDrawFaults(mesh, UNREAD);
    else
      setDrawFault(mesh, {
        code: UNREAD,
        message: `Its flow is left unknown, because ${copies} copies of ${vertices} vertices pass what is left of the ${side * FLOW_TEXTURE_SIZE} that are followed at once.`,
        category: "warning",
      });
  const inverse: number[] = camera.projectionMatrix.clone().invert().elements;
  return {
    width,
    height,
    shot: props.shot,
    camera,
    away: new THREE.Vector4(inverse[2], inverse[6], inverse[10], inverse[14]),
    floor:
      camera.coordinateSystem === THREE.WebGLCoordinateSystem &&
      !camera.reversedDepth
        ? -1
        : 0,
    surfaces,
    targets,
  };
}

/** The fault of a mesh whose vertices found no room. */
const UNREAD: string = "flow-unread";
