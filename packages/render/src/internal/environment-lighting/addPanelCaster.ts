import * as THREE from "three";

import { PANEL_CASTERS } from "./PANEL_CASTERS";

/**
 * Give an area light a point light on its panel that is black and casts.
 *
 * three.js draws no shadow map for a rectangle. It draws one around the point
 * light and hands it to every program, where `installPanelShadows` finds it. It
 * stands at the centre, and `withPanelSample` moves it over the panel from one
 * sample of a frame to the next.
 */
export function addPanelCaster(light: THREE.RectAreaLight): THREE.PointLight {
  const caster: THREE.PointLight = new THREE.PointLight(0x000000, 0);
  PANEL_CASTERS.set(light, caster);
  light.add(caster);
  // An area light of three.js holds nothing of its own to release.
  Object.assign(light, { dispose: (): void => caster.dispose() });
  return caster;
}
