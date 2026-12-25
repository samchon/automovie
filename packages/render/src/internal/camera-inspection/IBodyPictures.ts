import type * as THREE from "three";

import type { IOutlineBody } from "../render-modes/IOutlineBody";

/** A scene that stands ready to be drawn as bodies and distances. */
export interface IBodyPictures {
  /** The bodies in the order of their numbers. */
  readonly bodies: readonly IOutlineBody[];

  /**
   * Update which meshes draw as fully opaque (`uCover = 1`) instead of their
   * own hiding share, touching only semi-transparent meshes.
   */
  readonly setSolid?: (solid: ReadonlySet<THREE.Object3D>) => void;

  /**
   * Whether every mesh in `solid` already has hiding share `1`, so forcing
   * `solid` opaque changes no whole-scene uniform.
   */
  readonly isAllOpaque?: (solid: ReadonlySet<THREE.Object3D>) => boolean;

  /**
   * Draw a window of the picture and read it back from the bottom row up, four
   * numbers for a sample: the distance from the camera, zero for nothing and
   * negative for a facet turned away, the body's number and two unused here.
   *
   * @param shown The meshes to draw, all without it.
   * @param into Optional preallocated readback buffer of length `4 * width * height`.
   */
  readonly draw: (
    target: THREE.WebGLRenderTarget,
    window: IBodyPictures.IWindow,
    shown?: ReadonlySet<THREE.Object3D>,
    into?: Float32Array,
  ) => Float32Array;
}

export namespace IBodyPictures {
  /** A part of a raster. */
  export interface IWindow {
    /** The left column of the part. */
    readonly x: number;

    /** The bottom row of the part. */
    readonly y: number;

    /** The columns of the part. */
    readonly width: number;

    /** The rows of the part. */
    readonly height: number;

    /** The columns of the whole raster. */
    readonly rasterWidth: number;

    /** The rows of the whole raster. */
    readonly rasterHeight: number;
  }
}
