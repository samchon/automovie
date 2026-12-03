import * as THREE from "three";

import { AutoMovieRenderMaterial } from "./AutoMovieRenderMaterial";
import type { IAutoMovieRenderMaterialOverlayShading } from "./IAutoMovieRenderMaterialOverlayShading";
import type { IAutoMovieRenderMaterialOverlayShape } from "./IAutoMovieRenderMaterialOverlayShape";
import type { IAutoMovieRenderMaterialShaderSource } from "./IAutoMovieRenderMaterialShaderSource";
import { getOverlayFlatNormal } from "./materialOverlayShading/internal/getOverlayFlatNormal";
import { materialOverlayFragment } from "./materialOverlayShading/internal/materialOverlayFragment";
import { materialOverlayVertex } from "./materialOverlayShading/internal/materialOverlayVertex";

/** Public operations for Auto Movie Render Material Overlay Shading. */
export namespace AutoMovieRenderMaterialOverlayShading {
  /**
   * Compose overlays in order, with coverage equal to image alpha times
   * strength. Linear colour factors modify each image before multiply tint or
   * replacement of the base colour; optional roughness mixes by the same
   * coverage.
   *
   * A tint normal's xy slopes scale by normalScale times strength and combine
   * with the existing tangent normal by whiteout blending; this branch does not
   * use color alpha and retains the sampled z factor even at zero strength.
   * Replacement normals mix by alpha-times-strength coverage. A supplied normal
   * on a material without one adds the shared conventional flat map to provide
   * a tangent frame. These formulas do not establish measured tissue response
   * or observed appearance.
   */
  export function apply(
    material: THREE.MeshPhysicalMaterial,
    overlays: readonly IAutoMovieRenderMaterialOverlayShading[],
  ): void {
    if (overlays.length === 0) return;
    if (
      material.normalMap === null &&
      overlays.some(
        (o: IAutoMovieRenderMaterialOverlayShading): boolean => o.normal !== null,
      )
    ) {
      material.normalMap = getOverlayFlatNormal();
      material.userData.autoMovieOverlayFlatNormal = material.normalMap;
    }
    const uniforms: Record<string, THREE.IUniform> = {};
    overlays.forEach(
      (overlay: IAutoMovieRenderMaterialOverlayShading, i: number): void => {
        overlay.color.updateMatrix();
        uniforms[`overlayColorMap${i}`] = { value: overlay.color };
        uniforms[`overlayColorTransform${i}`] = {
          value: overlay.color.matrix.clone(),
        };
        uniforms[`overlayStrength${i}`] = { value: overlay.strength };
        uniforms[`overlayColorFactor${i}`] = {
          value: new THREE.Vector3(
            overlay.colorFactor.r,
            overlay.colorFactor.g,
            overlay.colorFactor.b,
          ),
        };
        if (overlay.roughness !== null)
          uniforms[`overlayRoughness${i}`] = { value: overlay.roughness };
        if (overlay.normal !== null) {
          overlay.normal.updateMatrix();
          uniforms[`overlayNormalMap${i}`] = { value: overlay.normal };
          uniforms[`overlayNormalTransform${i}`] = {
            value: overlay.normal.matrix.clone(),
          };
          uniforms[`overlayNormalScale${i}`] = { value: overlay.normalScale };
        }
      },
    );
    material.userData.overlays = overlays;
    const shapes: IAutoMovieRenderMaterialOverlayShape[] = overlays.map(
      (
        overlay: IAutoMovieRenderMaterialOverlayShading,
      ): IAutoMovieRenderMaterialOverlayShape => ({
        blend: overlay.blend,
        roughness: overlay.roughness !== null,
        normal: overlay.normal !== null,
      }),
    );
    AutoMovieRenderMaterial.addShaderPatch(material, {
      key: `automovie-overlays-${shapes
        .map(
          (shape: IAutoMovieRenderMaterialOverlayShape): string =>
            `${shape.blend[0]}${shape.roughness ? "r" : ""}${shape.normal ? "n" : ""}`,
        )
        .join(".")}`,
      apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = materialOverlayVertex(shader.vertexShader, shapes);
        shader.fragmentShader = materialOverlayFragment(
          shader.fragmentShader,
          shapes,
        );
      },
    });
  }
}
