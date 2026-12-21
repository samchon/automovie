import * as THREE from "three";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { applySectionPlanes } from "../render-modes/applySectionPlanes";
import { isDrawn } from "../three-kinds/isDrawn";
import type { IApplyInspectionSectionImplementationClippingEntry } from "./IApplyInspectionSectionImplementationClippingEntry";

/** Cut drawn scene materials and return a restoration callback. */
export function applyInspectionSection(
  props: AutoMovieRenderInspection.IApplySectionProps,
): () => void {
  const enabled: boolean = props.renderer.localClippingEnabled;
  const clipping: Map<
    THREE.Material,
    IApplyInspectionSectionImplementationClippingEntry
  > = new Map<
    THREE.Material,
    { planes: THREE.Plane[] | null; intersection: boolean }
  >();
  props.scene.traverse((object: THREE.Object3D): void => {
    if (!isDrawn(object)) return;
    if (Array.isArray(object.material)) {
      for (const one of object.material) record(one);
    } else {
      record(object.material);
    }
  });
  function record(one: THREE.Material): void {
    if (!clipping.has(one))
      clipping.set(one, {
        planes: one.clippingPlanes,
        intersection: one.clipIntersection,
      });
  }
  applySectionPlanes({
    renderer: props.renderer,
    root: props.scene,
    planes: [props.section],
  });
  return (): void => {
    for (const [material, prior] of clipping) {
      if (
        (material.clippingPlanes?.length ?? 0) !== (prior.planes?.length ?? 0)
      )
        material.needsUpdate = true;
      material.clippingPlanes = prior.planes;
      material.clipIntersection = prior.intersection;
    }
    props.renderer.localClippingEnabled = enabled;
  };
}
