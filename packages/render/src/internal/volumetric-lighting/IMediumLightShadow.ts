import * as THREE from "three";

/**
 * A drawn shadow map and how to read it.
 */
export interface IMediumLightShadow {
  /**
   * `"pcf"`: a compare-mode depth map; `"vsm"`: a variance moments map;
   * `"basic"`: a plain depth map; `"point"`: a compare-mode depth cube.
   */
  kind: "pcf" | "vsm" | "basic" | "point";

  /**
   * The texture to sample.
   */
  map: THREE.Texture;

  /**
   * World to shadow-map texture coordinates, for the flat kinds.
   */
  matrix: THREE.Matrix4;

  /**
   * The light's depth bias.
   */
  bias: number;

  /**
   * The shadow camera's near clip, metres.
   */
  near: number;

  /**
   * The shadow camera's far clip, metres.
   */
  far: number;
}
