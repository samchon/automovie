import type * as THREE from "three";

import { SCENE_CARTOONS } from "../cartoon-drawing/SCENE_CARTOONS";
import type { IConservativeVisibilityPlan } from "../visibility/IConservativeVisibilityPlan";
import type { ICertifiedModelLod } from "./ICertifiedModelLod";
import { collectModelLodOverrides } from "./collectModelLodOverrides";
import { withScopedGeometry } from "./withScopedGeometry";

/**
 * Run one draw with the coarsest detail tier of each mesh that is certified for its view,
 * and give every mesh its own geometry back on return or throw (#8763).
 *
 * The choice reads the camera, the size of the picture and the placed scene alone, so a
 * frame does not depend on the frames drawn before it. A cartoon keeps full geometry,
 * because its outlines follow the edges of the mesh itself. So does a scene under one
 * override material, which no mesh was certified for.
 */
export function withDetailTiers<T>(
  props: {
    readonly scene: THREE.Scene;
    readonly camera: THREE.Camera;
    /** Drawn pixels. Null keeps full geometry. */
    readonly viewport: ICertifiedModelLod.IViewport | null;
    readonly pass: IConservativeVisibilityPlan.PassKind;
    /** Whether the draw renders shadow maps, whose casters keep full geometry. */
    readonly shadowsActive: boolean;
    /** Whether the camera draws one face of a panorama. */
    readonly panorama: boolean;
  },
  draw: () => T,
): T {
  const { scene }: typeof props = props;
  if (scene.overrideMaterial !== null || SCENE_CARTOONS.has(scene))
    return draw();
  return withScopedGeometry(
    collectModelLodOverrides(
      scene,
      props.camera,
      props.viewport,
      props.pass,
      undefined,
      { shadowsActive: props.shadowsActive, panorama: props.panorama },
    ).overrides,
    draw,
  );
}
