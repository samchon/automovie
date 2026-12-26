import * as THREE from "three";

import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import type { IAutoMovieRenderScenePassRenderer } from "../../scene/viewer/IAutoMovieRenderScenePassRenderer";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { POSE_PASS } from "../render-passes/POSE_PASS";
import { findRenderPass } from "../render-passes/findRenderPass";
import { readPassSettings } from "../render-passes/readPassSettings";

/**
 * Draw a scene to which `applyRenderMode` applied a structural pass, at the
 * pass's defaults.
 *
 * A pass with a drawer of its own is drawn by it, since its applied scene may
 * write values and no picture. `applyRenderMode` gives the pose pass its bones
 * as meshes, so that one is rendered as it stands, as is every pass on a
 * renderer without a WebGL context.
 */
export function drawStructuralScene(
  renderer: IAutoMovieRenderScenePassRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  id: string,
  passes?: readonly IAutoMovieRenderPass[],
): void {
  const pass: IAutoMovieRenderPass = findRenderPass(id, passes);
  if (
    pass.open === undefined ||
    pass === POSE_PASS ||
    !isWebGLRenderer(renderer)
  ) {
    renderer.render(scene, camera);
    return;
  }
  const view: THREE.Vector4 = renderer.getCurrentViewport(new THREE.Vector4());
  const drawer: IAutoMovieRenderPass.IDrawer = pass.open();
  try {
    drawer.draw({
      renderer,
      scene,
      camera,
      values: readPassSettings(pass),
      width: view.z,
      height: view.w,
    });
  } catch (error) {
    restoreRenderModeState([() => drawer.dispose()], { error });
  }
  drawer.dispose();
}

function isWebGLRenderer(
  renderer: IAutoMovieRenderScenePassRenderer,
): renderer is THREE.WebGLRenderer {
  return "isWebGLRenderer" in renderer;
}
