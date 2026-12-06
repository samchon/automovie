import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { SurfaceAxis } from "./SurfaceAxis";

/**
 * A rigid, unarticulated rectangle and its evaluated dock frame.
 */
export interface ISurface {
  /**
   * The parameter naming this rectangle.
   */
  axis: SurfaceAxis;
  /**
   * The live prop reader.
   */
  frame(seconds: number): IAutoMovieRigidTransform;
  /**
   * The prop's baseline frame at the start.
   */
  propFrame: IAutoMovieRigidTransform;
  /**
   * Whether the prop is proven to stay at that frame through touchdown.
   */
  rests: boolean;
  /**
   * The surface's start origin in world metres.
   */
  origin: IAutoMovieVector3;
  /**
   * The surface's start orientation.
   */
  rotation: IAutoMovieRigidTransform["rotation"];
  /**
   * The rectangle's fixed orientation in its prop.
   */
  localRotation: IAutoMovieQuaternion;
  /**
   * Half-width along the surface's X axis, metres.
   */
  x: number;
  /**
   * Half-depth along the surface's Z axis, metres.
   */
  z: number;
}
