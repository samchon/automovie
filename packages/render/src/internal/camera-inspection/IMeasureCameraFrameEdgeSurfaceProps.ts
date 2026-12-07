import { Matrix4, Mesh, Plane } from "three";

/**
 * A required subject's admitted meshes and the delivery frame's planes.
 */
export interface IMeasureCameraFrameEdgeSurfaceProps {
  /**
   * Meshes from listCameraSubjectMeshes with current world matrices
   * and poses.
   */
  meshes: readonly Mesh[];

  /**
   * The four normalized inward side planes of the delivery frustum, world
   * metres.
   */
  sides: readonly Plane[];

  /**
   * The normalized inward near plane of the delivery frustum, world metres.
   */
  near: Plane;

  /**
   * World-to-clip matrix of the delivery camera, crop and aspect included.
   */
  projection: Matrix4;

  /**
   * Largest number of drawn triangles this call may examine.
   */
  triangleBudget: number;
}
