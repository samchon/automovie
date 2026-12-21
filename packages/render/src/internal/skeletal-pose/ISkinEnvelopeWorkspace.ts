import type { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type * as THREE from "three";

/**
 * Caller-owned reusable scratch workspace for {@link computeSkinPoseEnvelope},
 * stored on {@link ISkinPose} so culling-bound evaluation holds zero hidden
 * module-level state.
 */
export interface ISkinEnvelopeWorkspace {
  /** Shared geometry-owned scratch arrays for {@link AutoMovieGeometrySkinning.computePoseEnvelope}. */
  readonly geometry: AutoMovieGeometrySkinning.ISkinEnvelopeWorkspace;
  /** Scratch point used only when reading non-packed Three.js buffer attributes. */
  readonly point: THREE.Vector3;
  /** Scratch AABB used only when reading non-packed Three.js buffer attributes. */
  readonly box: THREE.Box3;
}
