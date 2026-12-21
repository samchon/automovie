import * as THREE from "three";

import { isDirectionalLight } from "../three-kinds/isDirectionalLight";
import { isLight } from "../three-kinds/isLight";
import { isPointLight } from "../three-kinds/isPointLight";
import { isRectAreaLight } from "../three-kinds/isRectAreaLight";
import { isSpotLight } from "../three-kinds/isSpotLight";
import type { IMediumLight } from "./IMediumLight";
import { cubeMediumLightShadow } from "./cubeMediumLightShadow";
import { flatMediumLightShadow } from "./flatMediumLightShadow";

/**
 * The scene's lights as the medium's march reads them, in world space, in scene
 * traversal order.
 *
 * Each visible directional, point, spot and rectangular area light becomes one
 * record carrying its colour times its intensity, so every channel is the
 * photometric quantity the beauty pass lights surfaces with: lux for a
 * directional light, candela for point and spot lights and nits for a panel. A
 * directional or spot light's direction of travel runs from the light toward
 * its target, as the renderer aims it; a panel emits toward its local −Z from
 * its local XY plane, with half extents along its world X and Y axes and its
 * scale ignored, as the renderer reads it.
 *
 * A light's shadow is read only while `shadows` is true and the light casts a
 * shadow whose map the renderer has drawn: a compare-mode depth map for
 * percentage-closer filtering, the moments map for variance shadows, a plain
 * depth map otherwise, and a cube compare map for a point light. A point light
 * whose map is not a compare cube casts no shadow in the medium.
 */
export function collectMediumLights(
  scene: THREE.Scene,
  shadows: boolean,
): IMediumLight[] {
  scene.updateMatrixWorld();
  const lights: IMediumLight[] = [];
  const rotation: THREE.Matrix4 = new THREE.Matrix4();
  scene.traverseVisible((object: THREE.Object3D): void => {
    if (!isLight(object)) return;
    const color: THREE.Vector3 = new THREE.Vector3(
      object.color.r,
      object.color.g,
      object.color.b,
    ).multiplyScalar(object.intensity);
    const position: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
      object.matrixWorld,
    );
    if (isDirectionalLight(object) || isSpotLight(object)) {
      object.target.updateMatrixWorld();
      const direction: THREE.Vector3 = new THREE.Vector3()
        .setFromMatrixPosition(object.target.matrixWorld)
        .sub(position)
        .normalize();
      const shadow: IMediumLight["shadow"] = shadows
        ? flatMediumLightShadow(object)
        : null;
      if (isDirectionalLight(object))
        lights.push({
          kind: "directional",
          color,
          position,
          direction,
          range: 0,
          cone: -1,
          across: new THREE.Vector3(),
          up: new THREE.Vector3(),
          shadow,
        });
      else
        lights.push({
          kind: "spot",
          color,
          position,
          direction,
          range: object.distance,
          cone: Math.cos(object.angle),
          across: new THREE.Vector3(),
          up: new THREE.Vector3(),
          shadow,
        });
    } else if (isPointLight(object))
      lights.push({
        kind: "point",
        color,
        position,
        direction: new THREE.Vector3(0, 0, -1),
        range: object.distance,
        cone: -1,
        across: new THREE.Vector3(),
        up: new THREE.Vector3(),
        shadow: shadows ? cubeMediumLightShadow(object) : null,
      });
    else if (isRectAreaLight(object)) {
      rotation.extractRotation(object.matrixWorld);
      lights.push({
        kind: "area",
        color,
        position,
        direction: new THREE.Vector3(0, 0, -1).applyMatrix4(rotation),
        range: 0,
        cone: -1,
        across: new THREE.Vector3(1, 0, 0)
          .applyMatrix4(rotation)
          .multiplyScalar(object.width / 2),
        up: new THREE.Vector3(0, 1, 0)
          .applyMatrix4(rotation)
          .multiplyScalar(object.height / 2),
        shadow: null,
      });
    }
  });
  return lights;
}
