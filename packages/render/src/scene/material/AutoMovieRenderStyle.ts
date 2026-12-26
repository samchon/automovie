import type { IAutoMovieRenderStyle } from "@automovie/interface";
import type * as THREE from "three";

import { MESH_CARTOON_FORMS } from "../../internal/cartoon-drawing/MESH_CARTOON_FORMS";
import { bindRenderStyle } from "../../internal/cartoon-drawing/bindRenderStyle";
import { drawStyledScene } from "../../internal/cartoon-drawing/drawStyledScene";
import type { IAutoMovieRenderCartoonForm } from "../mesh/IAutoMovieRenderCartoonForm";

/** Public operations on the style a scene is drawn in. */
export namespace AutoMovieRenderStyle {
  /**
   * Choose the style of every later beauty picture of a scene.
   *
   * Every beauty path of this package follows it: stills, films, the inspector
   * and their sub-frame samples. Shapes, lights, guide passes, masks and picks
   * stay as they are, and a scene without a style is drawn realistically. The
   * scene keeps the style until another one or null replaces it.
   */
  export function bind(
    scene: THREE.Scene,
    style: IAutoMovieRenderStyle | null,
  ): void {
    bindRenderStyle(scene, style);
  }

  /**
   * Draw a standalone view with the scene's bound style in the current target.
   * The host keeps its exposure, tone mapping and shadows. Without a cartoon
   * or under an override material this draws the native scene with its strands.
   * Release the renderer's line buffers with AutoMovieRenderSceneResource.releaseRenderer.
   */
  export function draw(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ): void {
    drawStyledScene(renderer, scene, camera);
  }

  /**
   * Say what a mesh stands for, so that a cartoon draws it as such.
   *
   * The maker of a mesh says it once. It also holds for the morph regions of the
   * mesh, and lasts as long as the mesh. A realistic picture does not read it.
   */
  export function describe(
    mesh: THREE.Mesh,
    form: IAutoMovieRenderCartoonForm,
  ): void {
    MESH_CARTOON_FORMS.set(mesh, form);
  }
}
