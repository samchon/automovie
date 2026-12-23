import * as THREE from "three";

import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";

/** The delivered picture: the scene as it was built. */
export const BEAUTY_PASS: IAutoMovieRenderPass = {
  id: "beauty",
  label: "Beauty",
  description: "The film's own picture, with its materials, lights and optics.",
  parameters: [],
  traits: { layers: "blend", response: true, samples: true, overlay: true },
  apply: (): IAutoMovieRenderModeHandle => ({
    mode: "beauty",
    effects: 0,
    semantic: null,
    restore: (): void => {},
  }),
  recolor: (color: number): THREE.Material =>
    new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
};
