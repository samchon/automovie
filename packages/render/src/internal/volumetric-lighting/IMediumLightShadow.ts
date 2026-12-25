import * as THREE from "three";

/**
 * A drawn shadow map and how to read it.
 */
export interface IMediumLightShadow {
  /**
   * `"pcf"`: a compare-mode depth map; `"vsm"`: a variance moments map;
   * `"basic"`: a plain depth map; `"point"`: a compare-mode depth cube;
   * `"cube"`: a plain depth cube.
   */
  kind: "pcf" | "vsm" | "basic" | "point" | "cube";

  /**
   * The texture to sample.
   */
  map: THREE.Texture;

  /** Where the light that drew the map stands. */
  position: THREE.Vector3;

  /**
   * The views the map holds, the finest first; empty for a cube.
   */
  views: IMediumLightShadow.IView[];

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

export namespace IMediumLightShadow {
  /** One flat view of a shadow map. */
  export interface IView {
    /** World to texture coordinates of the whole map. */
    matrix: THREE.Matrix4;

    /** The view's tile of the map: least u and v, then greatest u and v. */
    tile: THREE.Vector4;
  }
}
