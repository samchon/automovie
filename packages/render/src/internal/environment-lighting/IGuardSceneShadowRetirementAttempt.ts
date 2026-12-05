import * as THREE from "three";

export interface IGuardSceneShadowRetirementAttempt {
  resources: readonly (THREE.RenderTarget | THREE.Texture)[];
  nativeDepth: readonly WebGLTexture[];
  run: () => void;
}
